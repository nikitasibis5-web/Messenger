const DATABASE_ID = "pigeon-mail-db";

export default async ({ req, res, log, error }) => {
  const endpoint = (process.env.APPWRITE_FUNCTION_API_ENDPOINT || "").replace(/\/$/, "");
  const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID || "";
  const apiKey = process.env.APPWRITE_FUNCTION_API_KEY || "";

  if (!endpoint || !projectId || !apiKey) {
    error("Appwrite runtime credentials are not available.");
    return res.json({ ok: false, error: "appwrite_runtime_not_configured" }, 503);
  }

  if (req.method !== "GET" || (req.path !== "/" && req.path !== "/health")) {
    return res.json({ ok: false, error: "not_found" }, 404);
  }

  try {
    const response = await fetch(
      endpoint + "/tablesdb/" + encodeURIComponent(DATABASE_ID) + "/tables",
      {
        method: "GET",
        headers: {
          "X-Appwrite-Project": projectId,
          "X-Appwrite-Key": apiKey,
          "Content-Type": "application/json"
        }
      }
    );

    if (!response.ok) {
      const safeStatus = response.status;
      error("Appwrite database health check failed with HTTP " + safeStatus);
      return res.json({ ok: false, error: "database_check_failed", status: safeStatus }, 502);
    }

    const payload = await response.json();
    const tableIds = (payload.tables || []).map((table) => table.$id);
    log("Appwrite database health check passed; tables=" + tableIds.length);

    return res.json({
      ok: true,
      service: "Pigeon Mail Appwrite API",
      database: DATABASE_ID,
      tableCount: tableIds.length,
      tables: tableIds
    });
  } catch (e) {
    error("Appwrite database health check failed.");
    return res.json({ ok: false, error: "database_unreachable" }, 502);
  }
};
