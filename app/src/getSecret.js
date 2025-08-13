// getSecret.js
import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Load .env from two directories above (../../.env)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// Get region from .env or fallback
const region = process.env.AWS_REGION || "us-east-1";
const secret_name = process.env.AWS_SECRET_NAME || "rds/mysql/app-credentials";

// Create Secrets Manager client
const client = new SecretsManagerClient({ region });

export async function getRdsSecret() {
  try {
    const response = await client.send(
      new GetSecretValueCommand({
        SecretId: secret_name,
        VersionStage: "AWSCURRENT", // defaults to AWSCURRENT
      })
    );

    if ("SecretString" in response) {
      return JSON.parse(response.SecretString);
    } else {
      const buff = Buffer.from(response.SecretBinary, "base64");
      return JSON.parse(buff.toString("ascii"));
    }
  } catch (error) {
    console.error("❌ Failed to retrieve secret:", error);
    throw error;
  }
}
