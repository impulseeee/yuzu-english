"""Build paginated English → Chinese lookups. Run after the offline shell is built."""
import csv
import hashlib
import json
from pathlib import Path
import re
import sys

SHA256 = "d1ecbdf9ee2b920afb6f430ca6b6bb9f559588cf0dff86e04bd255f9390843cc"
target = Path("dist/lexicon-v1")
target.mkdir(parents=True, exist_ok=True)
source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != SHA256:
    raise ValueError("Unexpected ECDICT version. Check source and license before updating.")

def write(name, data):
    text = json.dumps(data, ensure_ascii=False, separators=(",",":"))
    (target / (str(name)+".json")).write_text(text, encoding="utf-8")

def key(s):
    return " ".join(s.lower().replace("’", "'").split())

entries = []
sets = {tag: [] for tag in "zk gk cet4 cet6 ky ielts toefl gre".split()}
han = re.compile(r"[\u3400-\u9fff]")
with source.open(encoding="utf-8-sig", newline="") as stream:
    for row in csv.DictReader(stream):
        word = row["word"].strip()
        text = row["translation"].strip().replace(r"\n","\n")
        if not word or not han.search(text):
            continue
        tags = row["tag"].split()
        item = [word, text, row["phonetic"].strip(), tags]
        entries.append(item)
        if tags:
            frequency = min(int(row[k] or 0) or 10**7 for k in ["bnc","frq"])
            for tag in tags:
                if tag in sets:
                    sets[tag].append((frequency, item))
# Tiny range index plus independent sorted shards keep the initial bundle small.
entries.sort(key=lambda e:key(e[0]).encode('utf-16-be'))
ranges = []
for i in range(0,len(entries),768):
    part=entries[i:i+768]
    write(len(ranges),part)
    ranges.append([key(part[0][0]),key(part[-1][0])])
for tag, pairs in sets.items():
    write(tag, [item for _, item in sorted(pairs,key=lambda p:p[0])])
info={"total":len(entries),"ranges":ranges,"sets":{k:len(v) for k,v in sets.items()}}
write("index", info)
print(info["total"], "dictionary entries in",len(ranges),"shards.",info["sets"])
