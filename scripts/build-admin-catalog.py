"""Compile SGIS/vuski administrative geography into deployable search and boundary files."""
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

from hangul_romanize import Transliter
from hangul_romanize.rule import academic
from shapely import make_valid, union_all
from shapely.geometry import shape


SOURCE = "https://github.com/vuski/admdongkor/tree/master/ver20261001"
ROOT = Path(__file__).resolve().parent.parent / "public/place-catalog"
SUFFIX = re.compile(r"(특별자치시|특별자치도|광역시|특별시|시|군|구|읍|면|동|도)$")
OLD = {"강원특별자치도": ["강원도"], "전북특별자치도": ["전라북도", "전북도"],
       "전남광주통합특별시": ["광주특별시", "전남광주"],
       "제주특별자치도": ["제주도"], "경상남도": ["경남"], "경상북도": ["경북"],
       "전라남도": ["전남"], "충청남도": ["충남"], "충청북도": ["충북"], "경기도": ["경기"]}
romanize = Transliter(academic).translit


def key(name):
    return "".join(c for c in unicodedata.normalize("NFKC", name).lower()
                   if not c.isspace() and not unicodedata.category(c).startswith("P"))


def write(path, obj):
    data = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n"
    if not path.exists() or path.read_text(encoding="utf-8") != data:
        path.write_text(data, encoding="utf-8")


def polygons(geom):
    if geom.geom_type == "Polygon":
        yield geom
    elif hasattr(geom, "geoms"):
        for part in geom.geoms:
            yield from polygons(part)


def main():
    features = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["features"]
    grouped = defaultdict(list)
    former_by_district = {}
    if len(sys.argv) > 2:
        previous=json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))["features"]
        for feature in previous:
            props = feature["properties"]
            if str(props["sido"]) in {"29", "46"}:
                former_by_district[props["sggnm"]] = props["sidonm"]
    for feature in features:
        props = feature["properties"]
        province, district, town = props["sidonm"], props["sggnm"], props["adm_nm"].split()[-1]
        sido, sgg, eup = (str(props[k]) for k in ("sido", "sgg", "adm_cd2"))
        geom = make_valid(shape(feature["geometry"]))
        grouped[(sido, 1, province, ())].append(geom)
        parents = [province]
        if district and sgg != sido + "000" and district != province and sido != "36":
            compound=re.fullmatch(r"(.+?시)\s*(.+구)",district)
            parts=list(compound.groups()) if compound else [district]
            if len(parts) == 2:
                grouped[(sgg[:4] + "0", 2, parts[0], tuple(parents))].append(geom)
                parents.append(parts[0])
            grouped[(sgg, 2, parts[-1], tuple(parents))].append(geom)
            parents.append(parts[-1])
        grouped[(eup, 3, town, tuple(parents))].append(geom)
    historical = set()
    if len(sys.argv) > 2:
        for feature in previous:
            props = feature["properties"]
            if str(props["sido"]) in {"29", "46"}:
                item = (str(props["sido"]), 1, props["sidonm"], ("전남광주통합특별시",))
                grouped[item].append(make_valid(shape(feature["geometry"])))
                historical.add(item[0])
    names = defaultdict(list)
    counts = [0, 0, 0]
    active=set()
    provinces=[]
    for (code, level, name, parents), geoms in sorted(grouped.items()):
        geometry = union_all(geoms)
        center = geometry.representative_point()
        simplified = geometry.simplify(.000075, preserve_topology=True)
        encoded = []
        for poly in polygons(simplified):
            rings = [[[round(x, 5), round(y, 5)] for x, y in ring.coords]
                     for ring in (poly.exterior, *poly.interiors)]
            encoded.append([[round(v, 5) for v in poly.bounds], rings])
        short = SUFFIX.sub("", name) or name
        en = romanize(short).replace("-", "").title()
        ancestors = list(parents)
        if code.startswith("12"):
            former=former_by_district.get(parents[1] if len(parents)>1 else name)
            if former:
                ancestors.append(former)
        qualifiers = sorted({key(alias) for parent in ancestors for alias in
                             [parent, SUFFIX.sub("", parent), romanize(SUFFIX.sub("", parent)), *OLD.get(parent, [])]})
        row = [code, level, name, en, parents, round(center.y, 6), round(center.x, 6), code in historical, qualifiers]
        if level==1:
            provinces.append([code,list(dict.fromkeys([name,short,*OLD.get(name,[])]))])
        aliases = {key(name): 2, key(en): 1}
        aliases.setdefault(key(short), 1)
        full_en = romanize(name)
        if full_en:
            aliases.setdefault(key(full_en), 2)
        for old in OLD.get(name, []):
            aliases[key(old)] = 2
        for alias, rank in aliases.items():
            names[ord(alias[0]) % 64].append([alias, rank, row])
        write(ROOT / f"admin-{code}.json", [row, encoded])
        active.add(code)
        if code not in historical:
            counts[level - 1] += 1
    for bucket, rows in names.items():
        write(ROOT / f"admin-names-{bucket}.json", sorted(rows))
    for path in ROOT.glob("admin-*.json"):
        match=re.fullmatch(r"admin-(\d{2}|\d{5}|\d{10})\.json",path.name)
        if match and match[1] not in active:
            path.unlink()
    write(ROOT / "admin-source.json", {"source": SOURCE, "original": "통계청 SGIS",
                                      "license": "공공누리 제1유형", "modified": "경계 합집합 및 단순화",
                                      "date": "2026-10-01", "counts": counts,
                                      "historical": "https://github.com/vuski/admdongkor/tree/master/ver20260401"})
    write(ROOT / "admin-provinces.json",provinces)
    print(counts)


if __name__ == "__main__":
    main()
