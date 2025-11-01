import * as express from "express";
import { ObjectId } from "mongodb";
import { collections } from "./database";

export const employeeRouter = express.Router();
employeeRouter.use(express.json());

employeeRouter.get("/", async (_req, res) => {
    try {
        const employees = await collections?.employees?.aggregate([
            { $match: {} },
            {
                $lookup: {
                    from: "departments",
                    localField: "departmentId",
                    foreignField: "_id",
                    as: "dept"
                }
            },
            {
                $addFields: {
                    departmentName: { $ifNull: [ { $arrayElemAt: ["$dept.name", 0] }, null ] }
                }
            },
            { $project: { dept: 0 } }
        ]).toArray();
        res.status(200).send(employees);
    } catch (error) {
        res.status(500).send(error instanceof Error ? error.message : "Unknown error");
    }
});

employeeRouter.get("/:id", async (req, res) => {
    try {
        const id = req?.params?.id;
        const pipeline = [
            { $match: { _id: new ObjectId(id) } },
            {
                $lookup: {
                    from: "departments",
                    localField: "departmentId",
                    foreignField: "_id",
                    as: "dept"
                }
            },
            {
                $addFields: {
                    departmentName: { $ifNull: [ { $arrayElemAt: ["$dept.name", 0] }, null ] }
                }
            },
            { $project: { dept: 0 } }
        ];
        const agg = await collections?.employees?.aggregate(pipeline).toArray();
        const employee = agg && agg[0];

        if (employee) {
            res.status(200).send(employee);
        } else {
            res.status(404).send(`Failed to find an employee: ID ${id}`);
        }
    } catch (error) {
        res.status(404).send(`Failed to find an employee: ID ${req?.params?.id}`);
    }
});

employeeRouter.post("/", async (req, res) => {
    try {
        const employee = req.body as any;

        // If client sent `_id` from the form, never use it as Mongo _id.
        // - If `_id` is a non-empty string, copy it to `empId`.
        // - In all cases, remove `_id` before insert to let Mongo generate ObjectId.
        if (typeof employee._id === 'string') {
            const trimmed = employee._id.trim();
            if (trimmed) {
                employee.empId = trimmed;
            }
            delete employee._id;
        }
        // If empId exists but is empty string, remove it
        if (typeof employee.empId === 'string' && employee.empId.trim() === '') {
            delete employee.empId;
        }

        // Resolve and require departmentId
        const doc: any = { ...employee };
        if (typeof doc.empId === 'string' && doc.empId.trim()) {
            doc.empId = doc.empId.trim();
        }

        async function resolveDepartmentId(): Promise<ObjectId> {
            if (typeof doc.departmentId === 'string' && doc.departmentId.trim().length === 24) {
                try { return new ObjectId(doc.departmentId.trim()); } catch { }
            }
            const deptName = typeof doc.departmentName === 'string' && doc.departmentName.trim()
                ? doc.departmentName.trim() : 'General';
            const col = collections.departments!;
            const existing = await col.findOne({ name: deptName });
            if (existing?._id) return existing._id as ObjectId;
            const ins = await col.insertOne({ name: deptName });
            return ins.insertedId as ObjectId;
        }
        doc.departmentId = await resolveDepartmentId();
        delete doc.departmentName;

        // If empId was provided by the client, keep it as a string field.
        const result = await collections?.employees?.insertOne(doc);

        if (result?.acknowledged) {
            res.status(201).send(`Created a new employee: ID ${result.insertedId}.`);
        } else {
            res.status(500).send("Failed to create a new employee.");
        }
    } catch (error) {
        console.error(error);
        res.status(400).send(error instanceof Error ? error.message : "Unknown error");
    }
});

employeeRouter.put("/:id", async (req, res) => {
    try {
        const id = req?.params?.id;
        const employee = req.body as any;
        // Prevent client from sending a top-level `_id` that would conflict with the
        // route param; map it to empId if non-empty and remove it before the update.
        if (typeof employee._id === 'string') {
            const trimmed = employee._id.trim();
            if (trimmed) {
                employee.empId = trimmed;
            }
            delete employee._id;
        }
        if (typeof employee.empId === 'string' && employee.empId.trim() === '') {
            delete employee.empId;
        }

        const doc: any = { ...employee };
        if (typeof doc.empId === 'string' && doc.empId.trim()) {
            doc.empId = doc.empId.trim();
        }

        // department assignment: only if client provided dept info
        if ('departmentId' in doc || 'departmentName' in doc) {
            async function resolveDepartmentId(): Promise<ObjectId> {
                // departmentId as string
                if (typeof doc.departmentId === 'string' && doc.departmentId.trim().length === 24) {
                    try { return new ObjectId(doc.departmentId.trim()); } catch { }
                }
                // departmentName field
                const deptName = typeof doc.departmentName === 'string' && doc.departmentName.trim()
                    ? doc.departmentName.trim() : 'General';
                const col = collections.departments!;
                const existing = await col.findOne({ name: deptName });
                if (existing?._id) return existing._id as ObjectId;
                const ins = await col.insertOne({ name: deptName });
                return ins.insertedId as ObjectId;
            }
            doc.departmentId = await resolveDepartmentId();
            delete doc.departmentName;
        } else {
            // Ensure we don't accidentally unset department
            delete doc.departmentId;
            delete doc.departmentName;
        }

        const query = { _id: new ObjectId(id) };
        const result = await collections?.employees?.updateOne(query, { $set: doc });

        if (result && result.matchedCount) {
            res.status(200).send(`Updated an employee: ID ${id}.`);
        } else if (!result?.matchedCount) {
            res.status(404).send(`Failed to find an employee: ID ${id}`);
        } else {
            res.status(304).send(`Failed to update an employee: ID ${id}`);
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error(message);
        res.status(400).send(message);
    }
});

employeeRouter.delete("/:id", async (req, res) => {
    try {
        const id = req?.params?.id;
        const query = { _id: new ObjectId(id) };
        const result = await collections?.employees?.deleteOne(query);

        if (result && result.deletedCount) {
            res.status(202).send(`Removed an employee: ID ${id}`);
        } else if (!result) {
            res.status(400).send(`Failed to remove an employee: ID ${id}`);
        } else if (!result.deletedCount) {
            res.status(404).send(`Failed to find an employee: ID ${id}`);
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error(message);
        res.status(400).send(message);
    }
});
