import { describe, it, expect, beforeEach } from "vitest";

interface Artifact {
  site: string;
  discoveryDate: bigint;
  description: string;
  material: string;
  status: bigint;
  registeredBy: string;
  lastUpdated: bigint;
}

interface Event {
  artifactId: string;
  eventType: string;
  initiator: string;
  timestamp: bigint;
  details: string;
}

interface MockContract {
  admin: string;
  paused: boolean;
  artifactCounter: bigint;
  artifacts: Map<string, Artifact>;
  authorizedUsers: Map<string, boolean>;
  events: Map<bigint, Event>;
  lastEventId: bigint;
  isAdmin(caller: string): boolean;
  isAuthorized(caller: string): boolean;
  setPaused(caller: string, pause: boolean): { value: boolean } | { error: number };
  addAuthorizedUser(caller: string, user: string): { value: boolean } | { error: number };
  removeAuthorizedUser(caller: string, user: string): { value: boolean } | { error: number };
  registerArtifact(
    caller: string,
    site: string,
    description: string,
    material: string
  ): { value: string } | { error: number };
  updateArtifactStatus(caller: string, artifactId: string, newStatus: bigint): { value: boolean } | { error: number };
  updateArtifactMetadata(
    caller: string,
    artifactId: string,
    site: string,
    description: string,
    material: string
  ): { value: boolean } | { error: number };
  getArtifact(artifactId: string): { value: Artifact } | { error: number };
}

const STATUS_DISCOVERED = 0n;
const STATUS_EXCAVATED = 1n;
const STATUS_ANALYZED = 2n;
const STATUS_STORED = 3n;
const STATUS_DISPLAYED = 4n;

const mockContract: MockContract = {
  admin: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
  paused: false,
  artifactCounter: 0n,
  artifacts: new Map(),
  authorizedUsers: new Map(),
  events: new Map(),
  lastEventId: 0n,

  isAdmin(caller: string) {
    return caller === this.admin;
  },

  isAuthorized(caller: string) {
    return this.isAdmin(caller) || (this.authorizedUsers.get(caller) || false);
  },

  setPaused(caller: string, pause: boolean) {
    if (!this.isAdmin(caller)) return { error: 100 };
    this.paused = pause;
    return { value: pause };
  },

  addAuthorizedUser(caller: string, user: string) {
    if (!this.isAdmin(caller)) return { error: 100 };
    if (user === "SP000000000000000000002Q6VF78") return { error: 106 };
    this.authorizedUsers.set(user, true);
    return { value: true };
  },

  removeAuthorizedUser(caller: string, user: string) {
    if (!this.isAdmin(caller)) return { error: 100 };
    this.authorizedUsers.delete(user);
    return { value: true };
  },

  registerArtifact(caller: string, site: string, description: string, material: string) {
    if (this.paused) return { error: 104 };
    if (!this.isAuthorized(caller)) return { error: 100 };
    if (site.length === 0 || description.length === 0 || material.length === 0) return { error: 104 };
    const artifactId = `artifact-${this.artifactCounter}`;
    if (this.artifacts.has(artifactId)) return { error: 102 };
    this.artifacts.set(artifactId, {
      site,
      discoveryDate: BigInt(1000),
      description,
      material,
      status: STATUS_DISCOVERED,
      registeredBy: caller,
      lastUpdated: BigInt(1000),
    });
    this.events.set(this.lastEventId, {
      artifactId,
      eventType: "register",
      initiator: caller,
      timestamp: BigInt(1000),
      details: "Artifact registered",
    });
    this.lastEventId++;
    this.artifactCounter++;
    return { value: artifactId };
  },

  updateArtifactStatus(caller: string, artifactId: string, newStatus: bigint) {
    if (this.paused) return { error: 104 };
    if (!this.isAuthorized(caller)) return { error: 100 };
    if (
      newStatus !== STATUS_DISCOVERED &&
      newStatus !== STATUS_EXCAVATED &&
      newStatus !== STATUS_ANALYZED &&
      newStatus !== STATUS_STORED &&
      newStatus !== STATUS_DISPLAYED
    ) return { error: 103 };
    const artifact = this.artifacts.get(artifactId);
    if (!artifact) return { error: 105 };
    this.artifacts.set(artifactId, { ...artifact, status: newStatus, lastUpdated: BigInt(1001) });
    this.events.set(this.lastEventId, {
      artifactId,
      eventType: "status-update",
      initiator: caller,
      timestamp: BigInt(1001),
      details: `Status updated to ${newStatus}`,
    });
    this.lastEventId++;
    return { value: true };
  },

  updateArtifactMetadata(caller: string, artifactId: string, site: string, description: string, material: string) {
    if (this.paused) return { error: 104 };
    if (!this.isAuthorized(caller)) return { error: 100 };
    if (site.length === 0 || description.length === 0 || material.length === 0) return { error: 104 };
    const artifact = this.artifacts.get(artifactId);
    if (!artifact) return { error: 105 };
    this.artifacts.set(artifactId, {
      ...artifact,
      site,
      description,
      material,
      lastUpdated: BigInt(1001),
    });
    this.events.set(this.lastEventId, {
      artifactId,
      eventType: "metadata-update",
      initiator: caller,
      timestamp: BigInt(1001),
      details: "Metadata updated",
    });
    this.lastEventId++;
    return { value: true };
  },

  getArtifact(artifactId: string) {
    const artifact = this.artifacts.get(artifactId);
    if (!artifact) return { error: 105 };
    return { value: artifact };
  },
};

describe("Artifact Registry Contract", () => {
  beforeEach(() => {
    mockContract.admin = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM";
    mockContract.paused = false;
    mockContract.artifactCounter = 0n;
    mockContract.artifacts = new Map();
    mockContract.authorizedUsers = new Map();
    mockContract.events = new Map();
    mockContract.lastEventId = 0n;
  });

  it("should allow admin to pause/unpause contract", () => {
    const result = mockContract.setPaused(mockContract.admin, true);
    expect(result).toEqual({ value: true });
    expect(mockContract.paused).toBe(true);
    const result2 = mockContract.setPaused(mockContract.admin, false);
    expect(result2).toEqual({ value: false });
    expect(mockContract.paused).toBe(false);
  });

  it("should prevent non-admin from pausing contract", () => {
    const result = mockContract.setPaused("ST2CY5...", true);
    expect(result).toEqual({ error: 100 });
  });

  it("should allow admin to add authorized user", () => {
    const result = mockContract.addAuthorizedUser(mockContract.admin, "ST2CY5...");
    expect(result).toEqual({ value: true });
    expect(mockContract.authorizedUsers.get("ST2CY5...")).toBe(true);
  });

  it("should prevent non-admin from adding authorized user", () => {
    const result = mockContract.addAuthorizedUser("ST2CY5...", "ST3NB...");
    expect(result).toEqual({ error: 100 });
  });

  it("should allow admin to remove authorized user", () => {
    mockContract.addAuthorizedUser(mockContract.admin, "ST2CY5...");
    const result = mockContract.removeAuthorizedUser(mockContract.admin, "ST2CY5...");
    expect(result).toEqual({ value: true });
    expect(mockContract.authorizedUsers.get("ST2CY5...")).toBeUndefined();
  });

  it("should register artifact with valid metadata", () => {
    mockContract.addAuthorizedUser(mockContract.admin, "ST2CY5...");
    const result = mockContract.registerArtifact(
      "ST2CY5...",
      "Pompeii",
      "Roman vase, circa 79 AD",
      "Ceramic"
    );
    expect(result).toMatchObject({ value: "artifact-0" });
    const artifact = mockContract.getArtifact("artifact-0");
    expect(artifact).toMatchObject({
      value: {
        site: "Pompeii",
        description: "Roman vase, circa 79 AD",
        material: "Ceramic",
        status: STATUS_DISCOVERED,
        registeredBy: "ST2CY5...",
      },
    });
    expect(mockContract.events.get(0n)).toMatchObject({
      artifactId: "artifact-0",
      eventType: "register",
      details: "Artifact registered",
    });
  });

  it("should prevent registration with invalid metadata", () => {
    mockContract.addAuthorizedUser(mockContract.admin, "ST2CY5...");
    const result = mockContract.registerArtifact("ST2CY5...", "", "Roman vase", "Ceramic");
    expect(result).toEqual({ error: 104 });
  });

  it("should allow authorized user to update artifact status", () => {
    mockContract.addAuthorizedUser(mockContract.admin, "ST2CY5...");
    const { value: artifactId } = mockContract.registerArtifact(
      "ST2CY5...",
      "Pompeii",
      "Roman vase",
      "Ceramic"
    );
    const result = mockContract.updateArtifactStatus("ST2CY5...", artifactId, STATUS_EXCAVATED);
    expect(result).toEqual({ value: true });
    const artifact = mockContract.getArtifact(artifactId);
    expect(artifact).toMatchObject({ value: { status: STATUS_EXCAVATED } });
    expect(mockContract.events.get(1n)).toMatchObject({
      artifactId,
      eventType: "status-update",
      details: "Status updated to 1",
    });
  });

  it("should prevent status update with invalid status", () => {
    mockContract.addAuthorizedUser(mockContract.admin, "ST2CY5...");
    const { value: artifactId } = mockContract.registerArtifact(
      "ST2CY5...",
      "Pompeii",
      "Roman vase",
      "Ceramic"
    );
    const result = mockContract.updateArtifactStatus("ST2CY5...", artifactId, 999n);
    expect(result).toEqual({ error: 103 });
  });

  it("should allow authorized user to update artifact metadata", () => {
    mockContract.addAuthorizedUser(mockContract.admin, "ST2CY5...");
    const { value: artifactId } = mockContract.registerArtifact(
      "ST2CY5...",
      "Pompeii",
      "Roman vase",
      "Ceramic"
    );
    const result = mockContract.updateArtifactMetadata(
      "ST2CY5...",
      artifactId,
      "Herculaneum",
      "Updated vase description",
      "Clay"
    );
    expect(result).toEqual({ value: true });
    const artifact = mockContract.getArtifact(artifactId);
    expect(artifact).toMatchObject({
      value: {
        site: "Herculaneum",
        description: "Updated vase description",
        material: "Clay",
      },
    });
    expect(mockContract.events.get(1n)).toMatchObject({
      artifactId,
      eventType: "metadata-update",
      details: "Metadata updated",
    });
  });

  it("should prevent unauthorized user from registering artifact", () => {
    const result = mockContract.registerArtifact("ST3NB...", "Pompeii", "Roman vase", "Ceramic");
    expect(result).toEqual({ error: 100 });
  });

  it("should prevent operations when paused", () => {
    mockContract.setPaused(mockContract.admin, true);
    mockContract.addAuthorizedUser(mockContract.admin, "ST2CY5...");
    const result = mockContract.registerArtifact("ST2CY5...", "Pompeii", "Roman vase", "Ceramic");
    expect(result).toEqual({ error: 104 });
  });
});