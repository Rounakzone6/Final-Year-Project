import mongoose from "mongoose";

const buildMongoUri = (rawUri) => {
  if (!rawUri) {
    throw new Error("MONGO_URI environment variable is not set");
  }
  const [base, query] = rawUri.split("?");
  const trimmedBase = base.replace(/\/+$/, "");
  const pathAfterScheme = trimmedBase.replace(/^mongodb(\+srv)?:\/\//, "");
  const hasDbName = pathAfterScheme.includes("/");
  const uriWithDb = hasDbName ? trimmedBase : `${trimmedBase}/Nestify`;
  return query ? `${uriWithDb}?${query}` : uriWithDb;
};

const connectDb = async () => {
  mongoose.connection.on("connected", () => {
    console.log("Database Connected");
  });
  mongoose.connection.on("error", (err) => {
    console.error("Database connection error:", err.message);
  });
  await mongoose.connect(buildMongoUri(process.env.MONGO_URI));
};

export default connectDb;
