"""Download only Geofabrik replication differences after the initial PBF import."""
import argparse
import json
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse

from osmium.replication import get_replication_header
from osmium.tools.pyosmium_up_to_date import pyosmium_up_to_date


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("pbf", type=Path, help="Retained South Korea extract with replication metadata")
parser.add_argument("--bootstrap", action="store_true", help="Build from the existing PBF without fetching changes")
args = parser.parse_args()
args.pbf = args.pbf.resolve()
root = Path(__file__).resolve().parent.parent
header = get_replication_header(str(args.pbf))
if header is None or header.sequence is None or not header.url:
    parser.error("South Korea extract lacks replication metadata")
source = urlparse(header.url)
if source.scheme != "https" or source.hostname != "download.geofabrik.de" or "/south-korea" not in source.path:
    parser.error("Unexpected replication source")
if not args.bootstrap:
    result = pyosmium_up_to_date(["-v", "--size", "32", "--socket-timeout", "30", str(args.pbf)])
    if result not in (0, 1):
        raise SystemExit(result)
    header = get_replication_header(str(args.pbf))
    manifest = root / "public/place-catalog/manifest.json"
    if manifest.exists() and json.loads(manifest.read_text(encoding="utf-8")).get("replicationSequence") == header.sequence:
        print(f"Place catalog is current at replication sequence {header.sequence}")
        raise SystemExit(0)
output = args.pbf.with_suffix(".catalog.jsonl")
subprocess.run([sys.executable, str(root / "scripts/extract-place-catalog.py"), str(args.pbf), str(output)], check=True)
snapshot = header.timestamp.isoformat() if header.timestamp else ""
subprocess.run(["node", str(root / "scripts/build-place-catalog.mjs"), str(output),
                snapshot, str(header.sequence)], cwd=root, check=True)
output.unlink(missing_ok=True)
