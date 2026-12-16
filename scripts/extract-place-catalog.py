"""Extract reusable OSM facts. The full PBF and replication state stay outside the site."""
import json
import sys

import osmium


class Extract(osmium.SimpleHandler):
    def __init__(self, output):
        super().__init__()
        self.output = output

    def emit(self, obj, kind, lat, lon, identifier=None):
        if not (33 <= lat <= 39 and 124 <= lon <= 132):
            return
        tags = {tag.k: tag.v for tag in obj.tags if tag.k in FIELDS}
        row = dict(id=identifier or obj.id, type=kind, lat=round(lat, 5), lon=round(lon, 5), tags=tags)
        row["updated"] = int(obj.timestamp.timestamp()) if obj.timestamp else 0
        self.output.write(json.dumps(row, ensure_ascii=False, separators=(",", ":")) + "\n")

    def node(self, obj):
        if eligible(obj.tags) and obj.location.valid():
            self.emit(obj, "node", obj.location.lat, obj.location.lon)

    def way(self, obj):
        if not eligible(obj.tags):
            return
        points = [(node.lat, node.lon) for node in obj.nodes if node.location.valid()]
        if points:
            self.emit(obj, "way", *points[len(points) // 2])

    def area(self, obj):
        if obj.from_way() or not eligible(obj.tags):
            return
        ring = next(iter(obj.outer_rings()), None)
        if ring:
            node = next((point for point in ring if point.location.valid()), None)
            if node is not None:
                self.emit(obj, "relation", node.lat, node.lon, obj.orig_id())


FIELDS = set("""name name:ko name:en place addr:housenumber addr:street addr:city
addr:province addr:state tourism historic amenity shop leisure cuisine breakfast natural route
garden:type diet:vegetarian highway drinking_water events_venue heritage wikidata""".split())
SELECTED = {
    "tourism": "attraction viewpoint museum gallery aquarium zoo camp_site hotel hostel guest_house apartment resort chalet motel",
    "amenity": "restaurant cafe arts_centre theatre marketplace library drinking_water events_venue",
    "shop": "bakery mall supermarket grocery convenience greengrocer",
    "leisure": "park spa playground sports_centre pitch stadium",
    "natural": "beach",
    "highway": "trailhead",
    "place": "state province county municipality city town village borough suburb quarter",
    "route": "hiking",
}
SELECTED = {key: set(values.split()) for key, values in SELECTED.items()}


def eligible(tags):
    return bool(tags.get("name") or tags.get("name:ko") or tags.get("name:en")) and (
        tags.get("historic") or tags.get("garden:type") == "botanical"
        or any(tags.get(key) in values for key, values in SELECTED.items())
    )


if __name__ == "__main__":
    with open(sys.argv[2], "w", encoding="utf-8") as output:
        Extract(output).apply_file(sys.argv[1], locations=True, idx="flex_mem")
