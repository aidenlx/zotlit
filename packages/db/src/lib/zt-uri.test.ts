import { describe, expect, it } from "vitest";

import {
  annotationOpenUri,
  attachmentOpenUri,
  itemSelectUri,
  itemUri,
  itemWebUrl,
  libraryViewUri,
  parseAnnotationOpenUri,
  parseItemSelectUri,
} from "./zt-uri";

describe("libraryViewUri", () => {
  it("names a personal-library item by its bare key", () => {
    expect(libraryViewUri("ABC12345", null)).toBe(
      "obsidian://zotlit/show-in-library?item-key=ABC12345",
    );
  });

  it("names a group-library item by its Indexed Key", () => {
    expect(libraryViewUri("ABC12345", 42)).toBe(
      "obsidian://zotlit/show-in-library?item-key=ABC12345g42",
    );
  });
});

describe("itemSelectUri", () => {
  it("uses the library path for personal items", () => {
    expect(itemSelectUri("ABC12345", null)).toBe(
      "zotero://select/library/items/ABC12345",
    );
  });

  it("uses the group path for group items", () => {
    expect(itemSelectUri("ABC12345", 42)).toBe(
      "zotero://select/groups/42/items/ABC12345",
    );
  });
});

describe("parseItemSelectUri", () => {
  it("reads back what itemSelectUri writes", () => {
    expect(parseItemSelectUri(itemSelectUri("ABC23456", null))).toEqual({
      key: "ABC23456",
      groupID: null,
    });
    expect(parseItemSelectUri(itemSelectUri("ABC23456", 42))).toEqual({
      key: "ABC23456",
      groupID: 42,
    });
  });

  it.each([
    ["an open link", "zotero://open/library/items/ABC23456"],
    ["a citation key link", "zotero://select/items/@smith2020"],
    ["a malformed key", "zotero://select/library/items/abc23456"],
    ["extra path segments", "zotero://select/library/items/ABC23456/extra"],
    ["no URL at all", "not a url"],
  ])("reads nothing from %s", (_, url) => {
    expect(parseItemSelectUri(url)).toBeNull();
  });
});

describe("attachmentOpenUri", () => {
  it("links to a personal-library attachment", () => {
    expect(attachmentOpenUri("ATCH1234", null)).toBe(
      "zotero://open/library/items/ATCH1234",
    );
  });

  it("links to a group-library attachment", () => {
    expect(attachmentOpenUri("ATCH1234", 7)).toBe(
      "zotero://open/groups/7/items/ATCH1234",
    );
  });
});

describe("annotationOpenUri", () => {
  it("links to the annotation within its attachment with a page hint", () => {
    expect(
      annotationOpenUri({
        attachmentKey: "ATCH1234",
        annotationKey: "ANNO5678",
        pageLabel: "12",
        groupID: null,
      }),
    ).toBe("zotero://open/library/items/ATCH1234?annotation=ANNO5678&page=12");
  });

  it("omits the page hint when there is no page label", () => {
    expect(
      annotationOpenUri({
        attachmentKey: "ATCH1234",
        annotationKey: "ANNO5678",
        pageLabel: null,
        groupID: 7,
      }),
    ).toBe("zotero://open/groups/7/items/ATCH1234?annotation=ANNO5678");
  });

  it("percent-encodes a page label exactly once so it round-trips through URL parsing", () => {
    const pageLabel = "S. 12";
    const uri = annotationOpenUri({
      attachmentKey: "ATCH1234",
      annotationKey: "ANNO5678",
      pageLabel,
      groupID: null,
    });
    expect(new URL(uri).searchParams.get("page")).toBe(pageLabel);
  });
});

describe("parseAnnotationOpenUri", () => {
  it("reads the attachment, annotation, and page label of a personal-library link", () => {
    expect(
      parseAnnotationOpenUri(
        "zotero://open/library/items/RGRPDF24?annotation=FDRFQ7C2&page=2",
      ),
    ).toEqual({
      attachmentKey: "RGRPDF24",
      annotationKey: "FDRFQ7C2",
      pageLabel: "2",
      groupID: null,
    });
  });

  it("reads the group of a group-library link, with no page label", () => {
    expect(
      parseAnnotationOpenUri(
        "zotero://open/groups/4200309/items/RGRPDF24?annotation=FDRFQ7C2",
      ),
    ).toEqual({
      attachmentKey: "RGRPDF24",
      annotationKey: "FDRFQ7C2",
      pageLabel: null,
      groupID: 4200309,
    });
  });

  it("reads back what annotationOpenUri writes", () => {
    const link = {
      attachmentKey: "RGRPDF24",
      annotationKey: "FDRFQ7C2",
      pageLabel: "S. 12",
      groupID: 7,
    };
    expect(parseAnnotationOpenUri(annotationOpenUri(link))).toEqual(link);
  });

  it.each([
    [
      "an attachment link with no annotation",
      "zotero://open/library/items/RGRPDF24",
    ],
    [
      "a select link",
      "zotero://select/library/items/RGRPDF24?annotation=FDRFQ7C2",
    ],
    [
      "a malformed annotation key",
      "zotero://open/library/items/RGRPDF24?annotation=nope",
    ],
    [
      "a malformed attachment key",
      "zotero://open/library/items/rgrpdf24?annotation=FDRFQ7C2",
    ],
    [
      "a group with no id",
      "zotero://open/groups//items/RGRPDF24?annotation=FDRFQ7C2",
    ],
    [
      "extra path segments",
      "zotero://open/library/items/RGRPDF24/extra?annotation=FDRFQ7C2",
    ],
    [
      "another scheme",
      "https://open/library/items/RGRPDF24?annotation=FDRFQ7C2",
    ],
    ["no URL at all", "not a url"],
  ])("reads nothing from %s", (_, url) => {
    expect(parseAnnotationOpenUri(url)).toBeNull();
  });
});

describe("itemWebUrl", () => {
  it("uses the groups URL when a groupID is present", () => {
    expect(itemWebUrl("ABC12345", 42, "aidenlx")).toBe(
      "https://www.zotero.org/groups/42/items/ABC12345",
    );
  });

  it("uses the groups URL even when username is null", () => {
    expect(itemWebUrl("ABC12345", 42, null)).toBe(
      "https://www.zotero.org/groups/42/items/ABC12345",
    );
  });

  it("uses the username slug URL for a personal item with a known username", () => {
    expect(itemWebUrl("ABC12345", null, "aidenlx")).toBe(
      "https://www.zotero.org/aidenlx/items/ABC12345",
    );
  });

  it("returns null for a personal item with no username", () => {
    expect(itemWebUrl("ABC12345", null, null)).toBeNull();
  });

  it("slugifies the username: spaces to underscores", () => {
    expect(itemWebUrl("ABC12345", null, "Aiden LX")).toBe(
      "https://www.zotero.org/aiden_lx/items/ABC12345",
    );
  });

  it("slugifies the username: strips chars outside [a-z0-9 ._-]", () => {
    expect(itemWebUrl("ABC12345", null, "user@name!")).toBe(
      "https://www.zotero.org/username/items/ABC12345",
    );
  });
});

describe("itemUri", () => {
  const synced = {
    userID: 475425,
    localUserKey: "v3aG8nQf",
    username: "aidenlx",
  };
  const local = { userID: null, localUserKey: "v3aG8nQf", username: null };

  it("uses the numeric account id once the account has synced", () => {
    expect(itemUri("ABC12345", null, synced)).toBe(
      "http://zotero.org/users/475425/items/ABC12345",
    );
  });

  it("uses the local key for a never-synced account", () => {
    expect(itemUri("ABC12345", null, local)).toBe(
      "http://zotero.org/users/local/v3aG8nQf/items/ABC12345",
    );
  });

  it("uses the groupID for a group item, whatever the account identity", () => {
    expect(itemUri("ABC12345", 42, synced)).toBe(
      "http://zotero.org/groups/42/items/ABC12345",
    );
    expect(
      itemUri("ABC12345", 42, {
        userID: null,
        localUserKey: null,
      }),
    ).toBe("http://zotero.org/groups/42/items/ABC12345");
  });

  it("returns null for a personal item on an account carrying neither id", () => {
    expect(
      itemUri("ABC12345", null, {
        userID: null,
        localUserKey: null,
      }),
    ).toBeNull();
  });
});
