import { test } from "node:test";
import assert from "node:assert/strict";
import { glowPath, glowKeyframes, GLOW_DURATION } from "../src/lib/glowPath.ts";

for (const [width, height, radius] of [[342, 704, 13], [270, 760, 13], [1086, 264, 15]]) {
  test(`glow follows a closed contour at uniform speed: ${width}×${height}`, () => {
    const path = glowPath(width, height, radius);
    const expected = 2 * (width + height - 4 - 4 * radius) + 2 * Math.PI * radius;
    assert.ok(Math.abs(path.perimeter - expected) < 1e-8);
    assert.equal(GLOW_DURATION, 30000);
    const first = path.points[0];
    const last = path.points.at(-1)!;
    assert.ok(Math.hypot(first.x - last.x, first.y - last.y) < 1e-8);
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1], b = path.points[i];
      const travel = b.distance - a.distance;
      assert.ok(travel > 0);
      const ratio = Math.hypot(b.x - a.x, b.y - a.y) / travel;
      assert.ok(ratio > 0.9996 && ratio < 1.00001, `Speed ratio ${ratio}`);
      assert.ok(b.x >= 0.999 && b.x <= width - 0.999);
      assert.ok(b.y >= 0.999 && b.y <= height - 0.999);
    }
    const frames = glowKeyframes(width, height, radius).frames;
    assert.equal(frames[0].offset, 0);
    assert.equal(frames.at(-1)!.offset, 1);
    assert.equal(frames[0].transform, frames.at(-1)!.transform);
  });
}
