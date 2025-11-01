import * as express from "express";
import { ObjectId } from "mongodb";
import { collections } from "./database";

export const departmentRouter = express.Router();
departmentRouter.use(express.json());

// List departments
departmentRouter.get("/", async (_req, res) => {
  try {
    const depts = await collections.departments?.find({}).toArray();
    res.status(200).send(depts ?? []);
  } catch (error) {
    res.status(500).send(error instanceof Error ? error.message : "Unknown error");
  }
});

// Get department by id
departmentRouter.get("/:id", async (req, res) => {
  try {
    const id = req?.params?.id;
    const query = { _id: new ObjectId(id) };
    const dept = await collections.departments?.findOne(query);
    if (dept) {
      res.status(200).send(dept);
    } else {
      res.status(404).send(`Failed to find a department: ID ${id}`);
    }
  } catch (error) {
    res.status(404).send(`Failed to find a department: ID ${req?.params?.id}`);
  }
});

// Create department
departmentRouter.post("/", async (req, res) => {
  try {
    const body = req.body as any;
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return res.status(400).send("'name' is required");
    }
    try {
      const result = await collections.departments?.insertOne({ name });
      if (result?.acknowledged) {
        return res.status(201).send({ _id: result.insertedId, name });
      }
    } catch (e: any) {
      // Handle duplicate name by returning the existing document
      const existing = await collections.departments?.findOne({ name });
      if (existing) {
        return res.status(200).send(existing);
      }
      throw e;
    }
    res.status(500).send("Failed to create a new department.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    res.status(400).send(message);
  }
});
