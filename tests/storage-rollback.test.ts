// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addLibraryAssets,
  getLibrarySnapshot,
  removeLibraryAssets,
  resetLibraryForTests,
  updateLibraryAsset,
} from "../src/services/assetLibrary";
import {
  createChoreoTemplate,
  getChoreoTemplateSnapshot,
  removeChoreoTemplate,
  resetChoreoTemplatesForTests,
  updateChoreoTemplate,
} from "../src/services/choreoTemplates";
import { createChoreoCue } from "../src/components/ledStudio/engine/choreography";

const SRC = "data:image/png;base64,AAAA";

/** Make every database write fail the way a full or closed database does. */
function breakWrites() {
  return vi.spyOn(IDBDatabase.prototype, "transaction").mockImplementation((() => {
    throw new Error("QuotaExceededError");
  }) as never);
}

async function storeOneAsset() {
  const [asset] = await addLibraryAssets([{ name: "Original", origin: "upload", src: SRC }]);
  return asset;
}

const templateInput = () => ({
  name: "Saved show",
  description: "",
  cues: [createChoreoCue([SRC], { name: "Scene 1" })],
  bpm: 120,
  timeScale: 1,
  loop: true,
});

beforeEach(async () => {
  await resetLibraryForTests();
  await resetChoreoTemplatesForTests();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("asset library write failures", () => {
  it("rejects an add and keeps the previous library in memory", async () => {
    await storeOneAsset();
    const spy = breakWrites();
    await expect(
      addLibraryAssets([{ name: "Doomed", origin: "upload", src: SRC }]),
    ).rejects.toThrow(/Could not save artwork in the asset library: QuotaExceededError/);
    spy.mockRestore();
    expect(getLibrarySnapshot().map((asset) => asset.name)).toEqual(["Original"]);
  });

  it("rolls an edit back when the database rejects the write", async () => {
    const asset = await storeOneAsset();
    const spy = breakWrites();
    await expect(updateLibraryAsset(asset.id, { name: "Renamed", favorite: true })).rejects.toThrow(
      /Could not update artwork in the asset library/,
    );
    spy.mockRestore();
    expect(getLibrarySnapshot()[0]).toMatchObject({ name: "Original", favorite: false });
  });

  it("restores deleted artwork when the delete cannot be persisted", async () => {
    const asset = await storeOneAsset();
    const spy = breakWrites();
    await expect(removeLibraryAssets([asset.id])).rejects.toThrow(
      /Could not remove artwork from the asset library/,
    );
    spy.mockRestore();
    expect(getLibrarySnapshot()).toHaveLength(1);
    expect(getLibrarySnapshot()[0].id).toBe(asset.id);
  });
});

describe("show template write failures", () => {
  it("does not keep a template that was never stored", async () => {
    const spy = breakWrites();
    await expect(createChoreoTemplate(templateInput())).rejects.toThrow(
      /Could not save the show template: QuotaExceededError/,
    );
    spy.mockRestore();
    expect(getChoreoTemplateSnapshot()).toHaveLength(0);
  });

  it("keeps the old template contents when an overwrite fails", async () => {
    const created = await createChoreoTemplate(templateInput());
    const spy = breakWrites();
    await expect(updateChoreoTemplate(created.id, { name: "Renamed" })).rejects.toThrow(
      /Could not update the show template/,
    );
    spy.mockRestore();
    expect(getChoreoTemplateSnapshot()[0]).toMatchObject({ id: created.id, name: "Saved show" });
  });

  it("keeps a template when its deletion fails", async () => {
    const created = await createChoreoTemplate(templateInput());
    const spy = breakWrites();
    await expect(removeChoreoTemplate(created.id)).rejects.toThrow(
      /Could not delete the show template/,
    );
    spy.mockRestore();
    expect(getChoreoTemplateSnapshot().map((template) => template.id)).toEqual([created.id]);
  });
});
