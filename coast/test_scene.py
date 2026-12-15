"""Check that both illustrations and the reveal encode the same 130 cases."""

import re
import unittest
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
HREF = "{http://www.w3.org/1999/xlink}href"


def read(name):
    return ET.parse(ROOT / f"{name}.svg").getroot()


def lights(name):
    points = read(name).find(".//*[@id='lights']")
    return [(int(point[0].get("cx")), int(point[0].get("cy"))) for point in points]


class CoastTests(unittest.TestCase):
    def test_switching_skies_preserves_all_points(self):
        points = lights("night")
        self.assertEqual(points, lights("sunset"))
        self.assertEqual(len(points), 130)
        self.assertEqual(len(set(points)), 130)
        self.assertTrue(all(0 < x < 1200 and 266 < y < 400 for x, y in points))

    def test_one_to_one_animation(self):
        starts, ends, outcomes = [], set(), Counter()
        for group in read("answer"):
            if not len(group) or group[0].get("class") != "glyph":
                continue
            end_x, end_y = map(int, re.findall(r"\d+", group.get("transform")))
            dx, dy = map(int, re.findall(r"(-?\d+)px", group[0].get("style")))
            starts.append((end_x + dx, end_y + dy))
            ends.add((end_x, end_y))
            outcomes[group[0][0].get(HREF)] += 1
        self.assertEqual(starts, lights("sunset"))
        self.assertEqual(len(ends), 130)
        self.assertEqual(outcomes, {"#pass": 115, "#miss": 15})
        self.assertEqual(f"{outcomes['#pass'] / len(ends):.2%}", "88.46%")

    def test_standalone_graphics(self):
        for name in ("sunset", "night", "answer"):
            svg = read(name)
            self.assertEqual(svg.get("viewBox"), "0 0 1200 400")
            self.assertIn("prefers-reduced-motion:no-preference", svg.find("{*}style").text)
            for node in svg.iter():
                self.assertTrue(node.get(HREF, "#").startswith("#"))
                self.assertNotEqual(node.tag.split("}")[-1], "script")


if __name__ == "__main__":
    unittest.main()
