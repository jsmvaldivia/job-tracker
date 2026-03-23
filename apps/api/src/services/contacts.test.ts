import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb } from "../test/db";
import { createTestApplication, createTestContact } from "../test/fixtures";
import type { Database } from "../db/client";
import {
  listContacts,
  createContact,
  updateContact,
  deleteContact,
} from "./contacts";
import { listEvents } from "./events";

describe("contacts service", () => {
  let db: Database;

  beforeEach(() => {
    db = createTestDb();
  });

  describe("listContacts", () => {
    it("should return empty array when no contacts", async () => {
      const app = await createTestApplication(db);
      const contacts = await listContacts(db, app.id);
      expect(contacts).toEqual([]);
    });

    it("should return all contacts for application", async () => {
      const app = await createTestApplication(db);
      await createTestContact(db, app.id, { name: "Alice" });
      await createTestContact(db, app.id, { name: "Bob" });

      const contacts = await listContacts(db, app.id);
      expect(contacts).toHaveLength(2);
      expect(contacts[0].name).toBe("Alice");
      expect(contacts[1].name).toBe("Bob");
    });

    it("should omit null fields from response", async () => {
      const app = await createTestApplication(db);
      await createTestContact(db, app.id, {
        name: "Alice",
        email: undefined,
        role: undefined,
      });

      const contacts = await listContacts(db, app.id);
      expect(contacts[0]).not.toHaveProperty("email");
      expect(contacts[0]).not.toHaveProperty("role");
      expect(contacts[0]).toHaveProperty("name");
    });

    it("should isolate contacts by application", async () => {
      const app1 = await createTestApplication(db, { company: "Company A" });
      const app2 = await createTestApplication(db, { company: "Company B" });

      await createTestContact(db, app1.id, { name: "Alice" });
      await createTestContact(db, app2.id, { name: "Bob" });

      const contacts1 = await listContacts(db, app1.id);
      const contacts2 = await listContacts(db, app2.id);

      expect(contacts1).toHaveLength(1);
      expect(contacts1[0].name).toBe("Alice");
      expect(contacts2).toHaveLength(1);
      expect(contacts2[0].name).toBe("Bob");
    });
  });

  describe("createContact", () => {
    it("should create contact with required fields", async () => {
      const app = await createTestApplication(db);
      const contact = await createContact(db, app.id, {
        name: "Jane Doe",
      });

      expect(contact.id).toBeDefined();
      expect(contact.name).toBe("Jane Doe");
      expect(contact.application_id).toBe(app.id);
    });

    it("should create contact with optional fields", async () => {
      const app = await createTestApplication(db);
      const contact = await createContact(db, app.id, {
        name: "Jane Doe",
        role: "Hiring Manager",
        email: "jane@example.com",
        linkedin_url: "https://linkedin.com/in/janedoe",
        notes: "Met at conference",
      });

      expect(contact.role).toBe("Hiring Manager");
      expect(contact.email).toBe("jane@example.com");
      expect(contact.linkedin_url).toBe("https://linkedin.com/in/janedoe");
      expect(contact.notes).toBe("Met at conference");
    });

    it("should throw validation error when name is missing", async () => {
      const app = await createTestApplication(db);
      await expect(
        createContact(db, app.id, { name: "" })
      ).rejects.toThrow("name is required");
    });

    it("should create an event when contact is created", async () => {
      const app = await createTestApplication(db);
      await createContact(db, app.id, { name: "Jane Doe" });

      const events = await listEvents(db, app.id);
      expect(events).toHaveLength(2); // app creation + contact added
      expect(events.some((e) => e.event === "Contact added: Jane Doe")).toBe(
        true
      );
    });

    it("should omit null fields from response", async () => {
      const app = await createTestApplication(db);
      const contact = await createContact(db, app.id, {
        name: "Jane Doe",
      });

      expect(contact).not.toHaveProperty("email");
      expect(contact).not.toHaveProperty("role");
      expect(contact).not.toHaveProperty("linkedin_url");
      expect(contact).not.toHaveProperty("notes");
    });
  });

  describe("updateContact", () => {
    it("should update contact fields", async () => {
      const app = await createTestApplication(db);
      const contact = await createTestContact(db, app.id, {
        name: "Old Name",
        email: "old@example.com",
      });

      const updated = await updateContact(db, contact.id, {
        name: "New Name",
        email: "new@example.com",
      });

      expect(updated.name).toBe("New Name");
      expect(updated.email).toBe("new@example.com");
    });

    it("should clear optional fields when set to null", async () => {
      const app = await createTestApplication(db);
      const contact = await createTestContact(db, app.id, {
        name: "Jane",
        email: "jane@example.com",
        role: "Manager",
      });

      const updated = await updateContact(db, contact.id, {
        email: null as any,
        role: null as any,
      });

      expect(updated).not.toHaveProperty("email");
      expect(updated).not.toHaveProperty("role");
      expect(updated.name).toBe("Jane");
    });

    it("should throw 404 error when contact not found", async () => {
      await expect(
        updateContact(db, "non-existent-id", { name: "Test" })
      ).rejects.toThrow("Contact not found");
    });
  });

  describe("deleteContact", () => {
    it("should delete contact", async () => {
      const app = await createTestApplication(db);
      const contact = await createTestContact(db, app.id);

      await deleteContact(db, contact.id);

      const contacts = await listContacts(db, app.id);
      expect(contacts).toHaveLength(0);
    });

    it("should throw 404 error when contact not found", async () => {
      await expect(deleteContact(db, "non-existent-id")).rejects.toThrow(
        "Contact not found"
      );
    });
  });
});
