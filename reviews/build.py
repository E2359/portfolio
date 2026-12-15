"""Make the small browser dataset and GitHub preview from the same CSV."""

import argparse
import csv
import json
import math
import statistics as stats
from pathlib import Path

HERE = Path(__file__).resolve().parent


def extract(path):
    names = {}
    rows = []
    with path.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            price = row["price_per_serving"].strip()
            count = row["number_of_reviews"].strip()
            if not price or not count:
                continue
            key = (row["brand_name"].strip(), row["product_name"].strip())
            if not all(key):
                raise ValueError("A brand and product name are required for grouping")
            price, count = float(price), int(count)
            if not math.isfinite(price) or price < 0 or count < 0:
                raise ValueError("Price and review count must be non-negative")
            pair = names.setdefault(key, len(names))
            rows.append([row["product_category"].strip(), pair, price, count])
    return rows


def panel(rows, offset, title, ink, tint):
    """Use shared axis limits. Fit each line only over observed prices."""
    prices = [row[2] for row in rows]
    logs = [math.log1p(row[3]) for row in rows]
    slope, intercept = stats.linear_regression(prices, logs)
    r = stats.correlation(prices, logs)
    if max(prices) > 8 or max(logs) > math.log1p(10000):
        raise ValueError("Update the shared axes for this sample")

    def x(price):
        return 60 + 330 * price / 8

    def y(log_count):
        return 182 - 122 * log_count / math.log1p(10000)

    lines = [
        f'<g transform="translate({offset} 0)">',
        f'<rect x="0" y="0" width="414" height="240" rx="14" fill="{tint}"/>',
        f'<text x="20" y="33" font-size="20" font-weight="bold">{title} · {len(rows)}</text>',
        f'<text x="394" y="33" text-anchor="end" font-size="18" font-weight="bold" fill="{ink}">r = {r:.3f}</text>',
    ]
    for count, label in [(1, "1"), (100, "100"), (10000, "10k")]:
        v = y(math.log1p(count))
        lines.extend([
            f'<path d="M60 {v:.1f}h330" stroke="#c6d2dd"/>',
            f'<text x="48" y="{v+5:.1f}" text-anchor="end">{label}</text>',
        ])
    for price in range(0, 9, 2):
        lines.append(f'<text x="{x(price)}" y="201" text-anchor="middle">{price}</text>')
    dots = "".join(f'M{x(p):.1f} {y(l):.1f}h0' for p, l in zip(prices, logs))
    left, right = min(prices), max(prices)
    line = f'M{x(left):.1f} {y(intercept+slope*left):.1f}L{x(right):.1f} {y(intercept+slope*right):.1f}'
    lines.extend([
        f'<path d="{dots}" stroke="{ink}" stroke-opacity=".52" stroke-width="5.6" stroke-linecap="round"/>',
        f'<path d="{line}" fill="none" stroke="white" stroke-width="6"/>',
        f'<path d="{line}" fill="none" stroke="{ink}" stroke-width="3"/>',
        '<text x="207" y="227" text-anchor="middle">Price per serving</text>',
        '</g>',
    ])
    return lines


def preview(rows):
    whey = [row for row in rows if row[0] == "Whey Protein"]
    lines = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="840" height="240" viewBox="0 0 840 240" role="img">',
        '<title>Price per serving and review count by listing</title>',
        '<desc>Log-scaled review counts are nearly flat overall and trend down for whey protein.</desc>',
        '<g font-family="Arial, sans-serif" font-size="15" fill="#17273a">',
        *panel(rows, 0, "All listings", "#2452bc", "#edf3ff"),
        *panel(whey, 426, "Whey protein", "#036d61", "#e7f6f1"),
        '</g></svg>',
    ]
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    catalog = extract(parser.parse_args().csv)
    chart = preview(catalog)
    with (HERE / "listings.json").open("w", encoding="utf-8", newline="\n") as out:
        out.write("[\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for r in catalog) + "\n]\n")
    (HERE / "preview.svg").write_text(chart, encoding="utf-8", newline="\n")
