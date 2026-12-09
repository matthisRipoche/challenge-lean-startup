// Photo de profil (EF-07) : qui la voit, et quelle clé de fichier est acceptée.
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  image: null as string | null,
  members: [] as { userId: string; teamId: string }[],
  deleteFile: vi.fn(),
  update: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/storage", () => ({ deleteFile: h.deleteFile }));
vi.mock("@/lib/db", () => ({
  db: {
    user: { findUnique: async () => ({ image: h.image }), update: h.update },
    teamMember: {
      findMany: async ({ where }: { where: { userId: string } }) => h.members.filter((m) => m.userId === where.userId),
      findFirst: async ({ where }: { where: { userId: string; teamId: { in: string[] } } }) =>
        h.members.find((m) => m.userId === where.userId && where.teamId.in.includes(m.teamId)) ?? null,
    },
  },
}));

import { getVisiblePhotoKey, setPhoto } from "@/lib/photo-data";

const key = (owner: string, n = "1") => `photo/${owner}/${n.repeat(8)}-1111-4111-8111-111111111111.jpg`;

beforeEach(() => {
  h.image = key("u1");
  h.members = [
    { userId: "u1", teamId: "t1" },
    { userId: "u2", teamId: "t1" },
    { userId: "u3", teamId: "t2" },
  ];
  h.deleteFile.mockClear();
  h.update.mockClear();
});

describe("getVisiblePhotoKey", () => {
  it("visible par la personne et par son équipe", async () => {
    expect(await getVisiblePhotoKey("u1", "u1")).toBe(key("u1"));
    expect(await getVisiblePhotoKey("u2", "u1")).toBe(key("u1"));
  });

  it("invisible pour une autre équipe et pour quelqu'un sans équipe", async () => {
    expect(await getVisiblePhotoKey("u3", "u1")).toBeNull();
    expect(await getVisiblePhotoKey("inconnu", "u1")).toBeNull();
  });

  // La colonne `image` peut être écrite à l'inscription : on ne sert que la photo du compte lui-même.
  it.each([
    ["la note vocale d'un autre", "voix/t1/11111111-1111-4111-8111-111111111111.webm"],
    ["la photo d'un autre compte", key("u2")],
    ["une adresse extérieure", "https://example.com/x.jpg"],
  ])("refuse %s", async (_name, image) => {
    h.image = image;
    expect(await getVisiblePhotoKey("u1", "u1")).toBeNull();
  });
});

describe("setPhoto", () => {
  it("la nouvelle photo efface l'ancien fichier", async () => {
    await setPhoto("u1", key("u1", "2"));
    expect(h.update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { image: key("u1", "2") } });
    expect(h.deleteFile).toHaveBeenCalledWith(key("u1"));
  });

  it("retirer la photo efface le fichier", async () => {
    await setPhoto("u1", null);
    expect(h.deleteFile).toHaveBeenCalledWith(key("u1"));
  });
});
