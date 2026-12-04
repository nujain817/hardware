"""Convert the Products Excel export into products.json for the store.

Usage: python3 import_products.py <Products.xlsx> <out_dir>
Writes products.json (public catalog), stock.json (starting stock, for the database)
and products_review.xlsx (for a human check).
"""
import sys, re, json, collections, os
import openpyxl

MENU = {
    "Showering": "Showers", "Tub & Shower": "Showers", "Steam Generator": "Showers", "Shower Seat": "Showers",
    "Lav Faucets": "Basin Faucets",
    "Sanitaryware": "Sanitaryware", "WC Connector": "Sanitaryware", "Stone Basins": "Sanitaryware",
    "Fittings & Allied": "Fittings & Drains",
    "Kitchen Faucets": "Kitchen", "Kitchen Sink": "Kitchen",
    "Bath Tub": "Bath Tubs, Vanities & Accessories", "Vanity": "Bath Tubs, Vanities & Accessories",
    "Mirror": "Bath Tubs, Vanities & Accessories", "Accessories": "Bath Tubs, Vanities & Accessories",
    "Hardware": "Bath Tubs, Vanities & Accessories",
    "Tiles": "Tiles & Surfaces", "Porcelain Slabs": "Tiles & Surfaces", "Marble Slab": "Tiles & Surfaces",
    "Spares": "Spares & Utilities", "Stainless Steel Water Tank": "Spares & Utilities", "Heat Pump": "Spares & Utilities",
}

# Finish families for the filter, checked in order; first keyword hit wins.
FAMILIES = [
    ("Not applicable", ["not applicable"]),
    ("Rose Gold", ["rose gold"]),
    ("Gold", ["gold"]),
    ("Bronze", ["bronze"]),
    ("Brass", ["brass"]),
    ("Copper", ["copper"]),
    ("Nickel", ["nickel"]),
    ("Black", ["black", "onyx", "honed black"]),
    ("Stainless Steel", ["stainless", "steel"]),
    ("Chrome", ["chrome"]),
    ("White", ["white", "ivory", "cashmere", "beige"]),
    ("Grey", ["grey", "silver"]),
]
FIX = {"Bhrushed": "Brushed", "Matt": "Matte", "Amari": ""}

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s).lower()).strip("-")

def finish(raw):
    raw = (raw or "").strip()
    m = re.match(r"^([A-Z]{2,6})\s*-\s*(.+)$", raw)
    code, name = (m.group(1), m.group(2)) if m else ("", raw)
    name = " ".join(FIX.get(w, w) for w in name.split()).strip()
    if name.isupper() or name.islower():
        name = name.title()
    name = re.sub(r"\s*BRZ$", "", name)
    name = re.sub(r"\s+\d+$", "", name)
    name = {"Chrome": "Polished Chrome"}.get(name, name)
    low = name.lower()
    fam = "Mixed finish" if ("&" in name or "/" in name) else None
    if not fam:
        fam = next((f for f, kws in FAMILIES if any(k in low for k in kws)), "Other")
    return code, name, fam

def tier(notes):
    t = re.sub(r"<[^>]+>", "", notes or "").lower()
    for w in ("Luxury", "Premium", "Popular"):
        if w.lower() in t:
            return w
    return None

def main(src, out):
    rows = list(openpyxl.load_workbook(src, read_only=True, data_only=True).worksheets[0].iter_rows(values_only=True))
    h = rows[0]
    recs = [dict(zip(h, r)) for r in rows[1:] if r[2]]
    items, stock = [], {}
    for r in recs:
        code, fname, fam = finish(r["Color"])
        series = (r["Series"] or "").strip()
        if series.lower() in ("", "generic", "others", "spares"):
            series = None
        avail = max(0, int(r["Fresh Stock"] or 0) - int(r["On Hold Qty"] or 0) - int(r["Damage Stock"] or 0))
        must = r["Must Order"] if r["Must Order"] not in (None, "", "NA") else None
        items.append({
            "code": str(r["Product Code"]).strip(),
            "name": " ".join(str(r["Description"]).split()),
            "brand": r["Brand"].strip(),
            "menu": MENU.get(r["Category"], "Spares & Utilities"),
            "category": r["Category"].strip(),
            "subCategory": r["Sub Category"].strip(),
            "series": series,
            "type": r["Type"],
            "finish": fname, "finishCode": code or None, "finishFamily": fam,
            "mrp": float(r["MRP"]), "gstPercent": r["GST %"],
            "tier": tier(r["Notes"]),
            "fragile": bool(r["Fragile"]),
            "alsoNeeds": [c.strip() for c in must.split(" or ")] if must else [],
            "createdAt": r["Created At"],
        })
        stock[items[-1]["code"]] = avail
    # Group finishes of the same product: same brand + series + name, all finishes different.
    groups = collections.defaultdict(list)
    for it in items:
        groups[(it["brand"], it["series"], it["name"].lower())].append(it)
    for (brand, series, name), g in groups.items():
        finishes = [x["finish"] for x in g]
        if len(g) > 1 and len(set(finishes)) == len(finishes):
            gid = slug(f"{brand}-{name}")
        else:
            gid = None
        for x in g:
            x["group"] = gid or slug(f"{x['brand']}-{x['code']}")
            x["slug"] = slug(f"{x['name']}-{x['code']}")
    os.makedirs(out, exist_ok=True)
    json.dump(items, open(os.path.join(out, "products.json"), "w"), indent=1, ensure_ascii=False)
    json.dump(stock, open(os.path.join(out, "stock.json"), "w"), indent=1)
    # Review workbook
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = "Products"
    cols = ["code", "name", "brand", "menu", "category", "subCategory", "series", "finish", "finishFamily", "mrp", "tier", "alsoNeeds", "group"]
    ws.append(cols + ["available stock"])
    for it in items:
        ws.append([", ".join(it[c]) if isinstance(it[c], list) else it[c] for c in cols] + [stock[it["code"]]])
    fs = wb.create_sheet("Finishes")
    fs.append(["Original colour in Excel", "Cleaned finish", "Filter family", "Products"])
    for raw, n in sorted(collections.Counter(r["Color"] for r in recs).items()):
        _, fname, fam = finish(raw)
        fs.append([raw, fname, fam, n])
    wb.save(os.path.join(out, "products_review.xlsx"))
    print(f"{len(items)} products, {len(set(i['group'] for i in items))} product pages, "
          f"{sum(1 for v in stock.values() if v > 0)} in stock, "
          f"{len(set(i['finish'] for i in items))} finishes, {len(set(i['finishFamily'] for i in items))} families")
    print(collections.Counter(i["finishFamily"] for i in items).most_common())
    print(collections.Counter(i["menu"] for i in items).most_common())

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
