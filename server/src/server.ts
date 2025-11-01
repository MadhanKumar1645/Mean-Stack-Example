import * as dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { connectToDatabase } from "./database";
import { employeeRouter } from "./employee.routes";
import { departmentRouter } from "./department.routes";

// Prefer Docker-provided env; only read config.env if not set
if (!process.env.ATLAS_URI) {
  dotenv.config({ path: "config.env" });
}

const { ATLAS_URI } = process.env;

if (!ATLAS_URI) {
  console.error(
    "No ATLAS_URI environment variable has been defined in config.env"
  );
  process.exit(1);
}

connectToDatabase(ATLAS_URI)
  .then(() => {
    const app = express();
    app.use(cors());
    
    // *** CHANGE HERE ***
    // The employeeRouter is now mounted at the root path ("/") 
    // This allows you to access /employees, /employees/:id, etc., directly at 
    // http://localhost:5200/
    app.use("/employees", employeeRouter);
    app.use("/departments", departmentRouter);

    // Root path helper: redirect to /employees
    app.get("/", (_req, res) => {
      res.redirect("/employees");
    });

    // start the Express server
    app.listen(5200, () => {
      // The console log is now accurate for the API endpoint:
      console.log(`Server running and API accessible at http://localhost:5200...`);
    });
  })
  .catch((error) => console.error(error));
