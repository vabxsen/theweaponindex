import { describe, expect, it } from "vitest";
import { cleanWikimediaUrl, wikimediaSrcSet, wikimediaThumb } from "../src/lib/wikimedia";

const url = "https://upload.wikimedia.org/wikipedia/commons/6/65/AK-47_type_II_noBG.png";

describe("wikimedia thumbnails", () => {
  it("builds standard thumbnail URLs", () => {
    expect(wikimediaThumb(url, 500, 2450)).toBe("https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/AK-47_type_II_noBG.png/500px-AK-47_type_II_noBG.png");
  });

  it("returns the original when the requested width is not smaller", () => {
    expect(wikimediaThumb(url, 1280, 1000)).toBe(url);
  });

  it("strips tracking query strings before building thumbnails", () => {
    const tracked = `${url}?utm_source=commons.wikimedia.org&utm_campaign=imageinfo`;
    expect(cleanWikimediaUrl(tracked)).toBe(url);
    expect(wikimediaThumb(tracked, 330, 2450)).not.toContain("?");
  });

  it("only offers widths below the original", () => {
    const { srcSet } = wikimediaSrcSet(url, 900);
    expect(srcSet).toContain("330w");
    expect(srcSet).toContain("500w");
    expect(srcSet).not.toContain("960w");
    expect(srcSet).toContain("900w");
  });
});
