// server/index.ts
import express from "express";

// server/routes.ts
import { createServer } from "node:http";

// server/db.ts
import pg from "pg";
var { Pool } = pg;
var pool = new Pool({
  connectionString: process.env.DATABASE_URL
});
var db_default = pool;

// server/routes.ts
function generateMasjidId() {
  const num = Math.floor(1e5 + Math.random() * 9e5);
  return `MSJ${num}`;
}
function generateCertificateId() {
  const num = Math.floor(1e9 + Math.random() * 9e9);
  return `NK${num}`;
}
function generateProposalId() {
  const num = Math.floor(1e5 + Math.random() * 9e5);
  return `MP${num}`;
}
function generateJobId() {
  const num = Math.floor(1e5 + Math.random() * 9e5);
  return `JOB${num}`;
}
function generateProfileId() {
  const num = Math.floor(1e5 + Math.random() * 9e5);
  return `PRF${num}`;
}
function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
async function registerRoutes(app2) {
  await db_default.query(`
    CREATE TABLE IF NOT EXISTS settings (
      id SERIAL PRIMARY KEY,
      upi_id VARCHAR(255) DEFAULT '9844398214@ybl',
      registration_fee VARCHAR(50) DEFAULT '500',
      renewal_fee VARCHAR(50) DEFAULT '300',
      nikah_fee VARCHAR(50) DEFAULT '200',
      admin_password VARCHAR(255) DEFAULT 'admin123'
    );
    INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
    ALTER TABLE settings ADD COLUMN IF NOT EXISTS nikah_fee VARCHAR(50) DEFAULT '200';

    CREATE TABLE IF NOT EXISTS masjids (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      masjid_id VARCHAR(20) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      address TEXT NOT NULL,
      city VARCHAR(255) NOT NULL,
      state VARCHAR(255) NOT NULL,
      pin VARCHAR(10) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      email VARCHAR(255) NOT NULL,
      donation_upi_id VARCHAR(255),
      committee JSONB DEFAULT '[]',
      status VARCHAR(20) DEFAULT 'pending',
      password VARCHAR(255) NOT NULL,
      subscription_expiry TIMESTAMPTZ,
      payment_verified BOOLEAN DEFAULT false,
      payment_screenshot TEXT,
      payment_transaction_id VARCHAR(255),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS nikahs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      certificate_id VARCHAR(20) UNIQUE NOT NULL,
      masjid_id VARCHAR(20) NOT NULL,
      masjid_name VARCHAR(255) NOT NULL,
      groom JSONB NOT NULL,
      bride JSONB NOT NULL,
      imam VARCHAR(255) NOT NULL,
      witness1 VARCHAR(255) NOT NULL,
      witness2 VARCHAR(255) NOT NULL,
      mahr VARCHAR(255) NOT NULL,
      date_of_nikah DATE NOT NULL,
      location TEXT NOT NULL,
      status VARCHAR(20) DEFAULT 'active',
      payment_screenshot TEXT,
      payment_transaction_id VARCHAR(255),
      nikah_fee VARCHAR(50) DEFAULT '0',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE nikahs ADD COLUMN IF NOT EXISTS payment_screenshot TEXT;
    ALTER TABLE nikahs ADD COLUMN IF NOT EXISTS payment_transaction_id VARCHAR(255);
    ALTER TABLE nikahs ADD COLUMN IF NOT EXISTS nikah_fee VARCHAR(50) DEFAULT '0';
    ALTER TABLE nikahs ADD COLUMN IF NOT EXISTS couple_photo TEXT;

    CREATE TABLE IF NOT EXISTS matrimony (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      proposal_id VARCHAR(20) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      age VARCHAR(10) NOT NULL,
      gender VARCHAR(10) NOT NULL,
      education VARCHAR(255) NOT NULL,
      occupation VARCHAR(255) NOT NULL,
      city VARCHAR(255) NOT NULL,
      state VARCHAR(255) NOT NULL,
      about TEXT NOT NULL,
      father_name VARCHAR(255) NOT NULL,
      contact_phone VARCHAR(20) NOT NULL,
      contact_email VARCHAR(255) NOT NULL,
      photo TEXT,
      posted_by VARCHAR(20) NOT NULL,
      masjid_id VARCHAR(20),
      masjid_name VARCHAR(255),
      status VARCHAR(20) DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      job_id VARCHAR(20) UNIQUE NOT NULL,
      role VARCHAR(50) NOT NULL,
      masjid_id VARCHAR(20) NOT NULL,
      masjid_name VARCHAR(255) NOT NULL,
      masjid_city VARCHAR(255) NOT NULL,
      masjid_state VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      salary VARCHAR(255) NOT NULL,
      accommodation VARCHAR(255) NOT NULL,
      experience VARCHAR(255) NOT NULL,
      contact_phone VARCHAR(20) NOT NULL,
      contact_email VARCHAR(255) NOT NULL,
      status VARCHAR(20) DEFAULT 'open',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS job_profiles (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      profile_id VARCHAR(20) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      age VARCHAR(10) NOT NULL,
      role VARCHAR(50) NOT NULL,
      qualification VARCHAR(255) NOT NULL,
      experience VARCHAR(255) NOT NULL,
      current_city VARCHAR(255) NOT NULL,
      current_state VARCHAR(255) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      email VARCHAR(255) NOT NULL,
      about TEXT NOT NULL,
      photo TEXT,
      status VARCHAR(20) DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE job_profiles ADD COLUMN IF NOT EXISTS masjid_id VARCHAR(50);
  `);
  app2.get("/api/settings", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM settings WHERE id = 1");
    const s = rows[0];
    res.json({ upiId: s.upi_id, registrationFee: s.registration_fee, renewalFee: s.renewal_fee, nikahFee: s.nikah_fee || "200", adminPassword: s.admin_password });
  });
  app2.put("/api/settings", async (req, res) => {
    const { upiId, registrationFee, renewalFee, nikahFee, adminPassword } = req.body;
    await db_default.query(`INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`);
    await db_default.query(
      "UPDATE settings SET upi_id = COALESCE($1, upi_id), registration_fee = COALESCE($2, registration_fee), renewal_fee = COALESCE($3, renewal_fee), nikah_fee = COALESCE($4, nikah_fee), admin_password = COALESCE($5, admin_password) WHERE id = 1",
      [upiId, registrationFee, renewalFee, nikahFee, adminPassword]
    );
    const { rows } = await db_default.query("SELECT * FROM settings WHERE id = 1");
    const s = rows[0];
    res.json({ upiId: s.upi_id, registrationFee: s.registration_fee, renewalFee: s.renewal_fee, nikahFee: s.nikah_fee || "200", adminPassword: s.admin_password });
  });
  app2.post("/api/admin/login", async (req, res) => {
    const { password } = req.body;
    const { rows } = await db_default.query("SELECT admin_password FROM settings WHERE id = 1");
    if (rows.length > 0 && rows[0].admin_password === password) {
      return res.json({ success: true });
    }
    res.json({ success: false });
  });
  app2.get("/api/masjids", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM masjids ORDER BY created_at DESC");
    res.json(rows.map(mapMasjidRow));
  });
  app2.get("/api/masjids/donations", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM masjids WHERE status = 'approved' AND donation_upi_id IS NOT NULL AND donation_upi_id != '' ORDER BY name");
    res.json(rows.map(mapMasjidRow));
  });
  app2.get("/api/masjids/:id", async (req, res) => {
    const { id } = req.params;
    const { rows } = await db_default.query("SELECT * FROM masjids WHERE id::text = $1 OR masjid_id = $1", [id]);
    if (rows.length === 0) return res.status(404).json({ error: "Masjid not found" });
    res.json(mapMasjidRow(rows[0]));
  });
  app2.post("/api/masjids/register", async (req, res) => {
    const { name, address, city, state, pin, phone, email, donationUpiId, committee, paymentScreenshot, paymentTransactionId } = req.body;
    const masjidId = generateMasjidId();
    const password = generatePassword();
    const { rows } = await db_default.query(
      `INSERT INTO masjids (masjid_id, name, address, city, state, pin, phone, email, donation_upi_id, committee, password, payment_screenshot, payment_transaction_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
      [masjidId, name, address, city, state, pin, phone, email, donationUpiId || null, JSON.stringify(committee || []), password, paymentScreenshot || null, paymentTransactionId || null]
    );
    res.json(mapMasjidRow(rows[0]));
  });
  app2.post("/api/masjids/login", async (req, res) => {
    const { masjidId, password } = req.body;
    const { rows } = await db_default.query("SELECT * FROM masjids WHERE masjid_id = $1 AND password = $2 AND status = 'approved'", [masjidId, password]);
    if (rows.length === 0) return res.json({ success: false });
    res.json({ success: true, masjid: mapMasjidRow(rows[0]) });
  });
  app2.put("/api/masjids/:id/approve", async (req, res) => {
    const expiry = /* @__PURE__ */ new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);
    const { rows } = await db_default.query(
      "UPDATE masjids SET status = 'approved', payment_verified = true, subscription_expiry = $2 WHERE id = $1 RETURNING *",
      [req.params.id, expiry.toISOString()]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapMasjidRow(rows[0]));
  });
  app2.put("/api/masjids/:id/reject", async (req, res) => {
    const { rows } = await db_default.query("UPDATE masjids SET status = 'rejected' WHERE id = $1 RETURNING *", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapMasjidRow(rows[0]));
  });
  app2.put("/api/masjids/:id/donation-upi", async (req, res) => {
    const { upiId } = req.body;
    const { rows } = await db_default.query("UPDATE masjids SET donation_upi_id = $2 WHERE id = $1 RETURNING *", [req.params.id, upiId]);
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapMasjidRow(rows[0]));
  });
  app2.get("/api/nikahs", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM nikahs ORDER BY created_at DESC");
    res.json(rows.map(mapNikahRow));
  });
  app2.get("/api/nikahs/masjid/:masjidId", async (req, res) => {
    const { rows } = await db_default.query("SELECT * FROM nikahs WHERE masjid_id = $1 ORDER BY created_at DESC", [req.params.masjidId]);
    res.json(rows.map(mapNikahRow));
  });
  app2.get("/api/nikahs/:id", async (req, res) => {
    const { id } = req.params;
    const { rows } = await db_default.query("SELECT * FROM nikahs WHERE id = $1", [id]);
    if (rows.length === 0) return res.status(404).json({ error: "Nikah not found" });
    res.json(mapNikahRow(rows[0]));
  });
  app2.get("/api/nikahs/certificate/:certificateId", async (req, res) => {
    const { rows } = await db_default.query("SELECT * FROM nikahs WHERE LOWER(certificate_id) = LOWER($1)", [req.params.certificateId]);
    if (rows.length === 0) return res.status(404).json({ error: "Certificate not found" });
    res.json(mapNikahRow(rows[0]));
  });
  app2.get("/api/nikahs/check-aadhaar/:aadhaar", async (req, res) => {
    const aadhaar = req.params.aadhaar;
    const { rows } = await db_default.query(
      "SELECT * FROM nikahs WHERE status = 'active' AND (groom->>'aadhaar' = $1 OR bride->>'aadhaar' = $1)",
      [aadhaar]
    );
    if (rows.length > 0) {
      return res.json({ duplicate: true, nikah: mapNikahRow(rows[0]) });
    }
    res.json({ duplicate: false });
  });
  app2.post("/api/nikahs", async (req, res) => {
    const { masjidId, masjidName, groom, bride, imam, witness1, witness2, mahr, dateOfNikah, location, couplePhoto, paymentScreenshot, paymentTransactionId, nikahFee } = req.body;
    const certificateId = generateCertificateId();
    const { rows } = await db_default.query(
      `INSERT INTO nikahs (certificate_id, masjid_id, masjid_name, groom, bride, imam, witness1, witness2, mahr, date_of_nikah, location, couple_photo, payment_screenshot, payment_transaction_id, nikah_fee)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING *`,
      [certificateId, masjidId, masjidName, JSON.stringify(groom), JSON.stringify(bride), imam, witness1, witness2, mahr, dateOfNikah, location, couplePhoto || null, paymentScreenshot || null, paymentTransactionId || null, nikahFee || "0"]
    );
    res.json(mapNikahRow(rows[0]));
  });
  app2.put("/api/nikahs/:id", async (req, res) => {
    const { groom, bride, imam, witness1, witness2, mahr, dateOfNikah, location, status } = req.body;
    const updates = [];
    const values = [];
    let idx = 1;
    if (groom) {
      updates.push(`groom = $${idx++}`);
      values.push(JSON.stringify(groom));
    }
    if (bride) {
      updates.push(`bride = $${idx++}`);
      values.push(JSON.stringify(bride));
    }
    if (imam) {
      updates.push(`imam = $${idx++}`);
      values.push(imam);
    }
    if (witness1) {
      updates.push(`witness1 = $${idx++}`);
      values.push(witness1);
    }
    if (witness2) {
      updates.push(`witness2 = $${idx++}`);
      values.push(witness2);
    }
    if (mahr) {
      updates.push(`mahr = $${idx++}`);
      values.push(mahr);
    }
    if (dateOfNikah) {
      updates.push(`date_of_nikah = $${idx++}`);
      values.push(dateOfNikah);
    }
    if (location) {
      updates.push(`location = $${idx++}`);
      values.push(location);
    }
    if (status) {
      updates.push(`status = $${idx++}`);
      values.push(status);
    }
    if (updates.length === 0) return res.status(400).json({ error: "No updates" });
    values.push(req.params.id);
    const { rows } = await db_default.query(
      `UPDATE nikahs SET ${updates.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapNikahRow(rows[0]));
  });
  app2.put("/api/nikahs/:id/divorce", async (req, res) => {
    const { rows } = await db_default.query("UPDATE nikahs SET status = 'divorced' WHERE id = $1 RETURNING *", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapNikahRow(rows[0]));
  });
  app2.get("/api/matrimony", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM matrimony WHERE status = 'active' ORDER BY created_at DESC");
    res.json(rows.map(mapMatrimonyRow));
  });
  app2.get("/api/matrimony/all", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM matrimony ORDER BY created_at DESC");
    res.json(rows.map(mapMatrimonyRow));
  });
  app2.get("/api/matrimony/masjid/:masjidId", async (req, res) => {
    const { rows } = await db_default.query("SELECT * FROM matrimony WHERE masjid_id = $1 ORDER BY created_at DESC", [req.params.masjidId]);
    res.json(rows.map(mapMatrimonyRow));
  });
  app2.post("/api/matrimony", async (req, res) => {
    const { name, age, gender, education, occupation, city, state, about, fatherName, contactPhone, contactEmail, photo, postedBy, masjidId, masjidName } = req.body;
    const proposalId = generateProposalId();
    const { rows } = await db_default.query(
      `INSERT INTO matrimony (proposal_id, name, age, gender, education, occupation, city, state, about, father_name, contact_phone, contact_email, photo, posted_by, masjid_id, masjid_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) RETURNING *`,
      [proposalId, name, age, gender, education, occupation, city, state, about, fatherName, contactPhone, contactEmail, photo || null, postedBy, masjidId || null, masjidName || null]
    );
    res.json(mapMatrimonyRow(rows[0]));
  });
  app2.put("/api/matrimony/:id/close", async (req, res) => {
    const { rows } = await db_default.query("UPDATE matrimony SET status = 'closed' WHERE id = $1 RETURNING *", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapMatrimonyRow(rows[0]));
  });
  app2.put("/api/matrimony/:id", async (req, res) => {
    const { name, age, gender, education, occupation, city, state, about, fatherName, contactPhone, contactEmail, photo } = req.body;
    const { rows } = await db_default.query(
      `UPDATE matrimony SET name=$2, age=$3, gender=$4, education=$5, occupation=$6, city=$7, state=$8, about=$9, father_name=$10, contact_phone=$11, contact_email=$12, photo=$13 WHERE id=$1 RETURNING *`,
      [req.params.id, name, age, gender, education, occupation, city, state, about, fatherName, contactPhone, contactEmail, photo || null]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapMatrimonyRow(rows[0]));
  });
  app2.delete("/api/matrimony/:id", async (req, res) => {
    await db_default.query("DELETE FROM matrimony WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  });
  app2.get("/api/jobs", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM jobs WHERE status = 'open' ORDER BY created_at DESC");
    res.json(rows.map(mapJobRow));
  });
  app2.get("/api/jobs/all", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM jobs ORDER BY created_at DESC");
    res.json(rows.map(mapJobRow));
  });
  app2.get("/api/jobs/masjid/:masjidId", async (req, res) => {
    const { rows } = await db_default.query("SELECT * FROM jobs WHERE masjid_id = $1 ORDER BY created_at DESC", [req.params.masjidId]);
    res.json(rows.map(mapJobRow));
  });
  app2.post("/api/jobs", async (req, res) => {
    const { role, masjidId, masjidName, masjidCity, masjidState, description, salary, accommodation, experience, contactPhone, contactEmail } = req.body;
    const jobId = generateJobId();
    const { rows } = await db_default.query(
      `INSERT INTO jobs (job_id, role, masjid_id, masjid_name, masjid_city, masjid_state, description, salary, accommodation, experience, contact_phone, contact_email)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [jobId, role, masjidId, masjidName, masjidCity, masjidState, description, salary, accommodation, experience, contactPhone, contactEmail]
    );
    res.json(mapJobRow(rows[0]));
  });
  app2.put("/api/jobs/:id/close", async (req, res) => {
    const { rows } = await db_default.query("UPDATE jobs SET status = 'closed' WHERE id = $1 RETURNING *", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapJobRow(rows[0]));
  });
  app2.put("/api/jobs/:id", async (req, res) => {
    const { role, description, salary, accommodation, experience, contactPhone, contactEmail } = req.body;
    const { rows } = await db_default.query(
      `UPDATE jobs SET role=$2, description=$3, salary=$4, accommodation=$5, experience=$6, contact_phone=$7, contact_email=$8 WHERE id=$1 RETURNING *`,
      [req.params.id, role, description, salary, accommodation, experience, contactPhone, contactEmail]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapJobRow(rows[0]));
  });
  app2.delete("/api/jobs/:id", async (req, res) => {
    await db_default.query("DELETE FROM jobs WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  });
  app2.get("/api/profiles", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM job_profiles WHERE status = 'active' ORDER BY created_at DESC");
    res.json(rows.map(mapProfileRow));
  });
  app2.get("/api/profiles/all", async (_req, res) => {
    const { rows } = await db_default.query("SELECT * FROM job_profiles ORDER BY created_at DESC");
    res.json(rows.map(mapProfileRow));
  });
  app2.get("/api/profiles/masjid/:masjidId", async (req, res) => {
    const { rows } = await db_default.query("SELECT * FROM job_profiles WHERE masjid_id = $1 ORDER BY created_at DESC", [req.params.masjidId]);
    res.json(rows.map(mapProfileRow));
  });
  app2.post("/api/profiles", async (req, res) => {
    const { name, age, role, qualification, experience, currentCity, currentState, phone, email, about, photo, masjidId } = req.body;
    const profileId = generateProfileId();
    const { rows } = await db_default.query(
      `INSERT INTO job_profiles (profile_id, name, age, role, qualification, experience, current_city, current_state, phone, email, about, photo, masjid_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
      [profileId, name, age, role, qualification, experience, currentCity, currentState, phone, email, about, photo || null, masjidId || null]
    );
    res.json(mapProfileRow(rows[0]));
  });
  app2.put("/api/profiles/:id/deactivate", async (req, res) => {
    const { rows } = await db_default.query("UPDATE job_profiles SET status = 'inactive' WHERE id = $1 RETURNING *", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapProfileRow(rows[0]));
  });
  app2.put("/api/profiles/:id", async (req, res) => {
    const { name, age, role, qualification, experience, currentCity, currentState, phone, email, about, photo } = req.body;
    const { rows } = await db_default.query(
      `UPDATE job_profiles SET name=$2, age=$3, role=$4, qualification=$5, experience=$6, current_city=$7, current_state=$8, phone=$9, email=$10, about=$11, photo=$12 WHERE id=$1 RETURNING *`,
      [req.params.id, name, age, role, qualification, experience, currentCity, currentState, phone, email, about, photo || null]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Not found" });
    res.json(mapProfileRow(rows[0]));
  });
  app2.delete("/api/profiles/:id", async (req, res) => {
    await db_default.query("DELETE FROM job_profiles WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  });
  app2.get("/api/stats", async (_req, res) => {
    const masjids = await db_default.query("SELECT status, COUNT(*) as count FROM masjids GROUP BY status");
    const nikahs = await db_default.query("SELECT status, COUNT(*) as count FROM nikahs GROUP BY status");
    const proposals = await db_default.query("SELECT COUNT(*) as count FROM matrimony WHERE status = 'active'");
    const jobs = await db_default.query("SELECT COUNT(*) as count FROM jobs WHERE status = 'open'");
    const profiles = await db_default.query("SELECT COUNT(*) as count FROM job_profiles WHERE status = 'active'");
    const masjidStats = {};
    masjids.rows.forEach((r) => {
      masjidStats[r.status] = parseInt(r.count);
    });
    const nikahStats = {};
    nikahs.rows.forEach((r) => {
      nikahStats[r.status] = parseInt(r.count);
    });
    res.json({
      totalMasjids: (masjidStats.pending || 0) + (masjidStats.approved || 0) + (masjidStats.rejected || 0),
      pendingMasjids: masjidStats.pending || 0,
      approvedMasjids: masjidStats.approved || 0,
      totalNikahs: (nikahStats.active || 0) + (nikahStats.divorced || 0),
      activeNikahs: nikahStats.active || 0,
      divorcedNikahs: nikahStats.divorced || 0,
      totalProposals: parseInt(proposals.rows[0]?.count || "0"),
      totalJobs: parseInt(jobs.rows[0]?.count || "0"),
      totalProfiles: parseInt(profiles.rows[0]?.count || "0")
    });
  });
  const httpServer = createServer(app2);
  return httpServer;
}
function mapMasjidRow(r) {
  return {
    id: r.id,
    masjidId: r.masjid_id,
    name: r.name,
    address: r.address,
    city: r.city,
    state: r.state,
    pin: r.pin,
    phone: r.phone,
    email: r.email,
    donationUpiId: r.donation_upi_id || "",
    committee: typeof r.committee === "string" ? JSON.parse(r.committee) : r.committee || [],
    status: r.status,
    password: r.password,
    subscriptionExpiry: r.subscription_expiry || "",
    paymentVerified: r.payment_verified || false,
    paymentScreenshot: r.payment_screenshot || "",
    paymentTransactionId: r.payment_transaction_id || "",
    createdAt: r.created_at
  };
}
function mapNikahRow(r) {
  return {
    id: r.id,
    certificateId: r.certificate_id,
    masjidId: r.masjid_id,
    masjidName: r.masjid_name,
    groom: typeof r.groom === "string" ? JSON.parse(r.groom) : r.groom,
    bride: typeof r.bride === "string" ? JSON.parse(r.bride) : r.bride,
    imam: r.imam,
    witness1: r.witness1,
    witness2: r.witness2,
    mahr: r.mahr,
    dateOfNikah: r.date_of_nikah,
    location: r.location,
    status: r.status,
    couplePhoto: r.couple_photo || "",
    paymentScreenshot: r.payment_screenshot || "",
    paymentTransactionId: r.payment_transaction_id || "",
    nikahFee: r.nikah_fee || "0",
    createdAt: r.created_at
  };
}
function mapMatrimonyRow(r) {
  return {
    id: r.id,
    proposalId: r.proposal_id,
    name: r.name,
    age: r.age,
    gender: r.gender,
    education: r.education,
    occupation: r.occupation,
    city: r.city,
    state: r.state,
    about: r.about,
    fatherName: r.father_name,
    contactPhone: r.contact_phone,
    contactEmail: r.contact_email,
    photo: r.photo || "",
    postedBy: r.posted_by,
    masjidId: r.masjid_id || "",
    masjidName: r.masjid_name || "",
    status: r.status,
    createdAt: r.created_at
  };
}
function mapJobRow(r) {
  return {
    id: r.id,
    jobId: r.job_id,
    role: r.role,
    masjidId: r.masjid_id,
    masjidName: r.masjid_name,
    masjidCity: r.masjid_city,
    masjidState: r.masjid_state,
    description: r.description,
    salary: r.salary,
    accommodation: r.accommodation,
    experience: r.experience,
    contactPhone: r.contact_phone,
    contactEmail: r.contact_email,
    status: r.status,
    createdAt: r.created_at
  };
}
function mapProfileRow(r) {
  return {
    id: r.id,
    profileId: r.profile_id,
    name: r.name,
    age: r.age,
    role: r.role,
    qualification: r.qualification,
    experience: r.experience,
    currentCity: r.current_city,
    currentState: r.current_state,
    phone: r.phone,
    email: r.email,
    about: r.about,
    photo: r.photo || "",
    masjidId: r.masjid_id || null,
    status: r.status,
    createdAt: r.created_at
  };
}

// server/index.ts
import * as fs from "fs";
import * as path from "path";
var app = express();
var log = console.log;
function setupCors(app2) {
  app2.use((req, res, next) => {
    const origins = /* @__PURE__ */ new Set();
    if (process.env.REPLIT_DEV_DOMAIN) {
      origins.add(`https://${process.env.REPLIT_DEV_DOMAIN}`);
    }
    if (process.env.REPLIT_DOMAINS) {
      process.env.REPLIT_DOMAINS.split(",").forEach((d) => {
        origins.add(`https://${d.trim()}`);
      });
    }
    const origin = req.header("origin");
    const isLocalhost = origin?.startsWith("http://localhost:") || origin?.startsWith("http://127.0.0.1:");
    if (origin && (origins.has(origin) || isLocalhost)) {
      res.header("Access-Control-Allow-Origin", origin);
      res.header(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS"
      );
      res.header("Access-Control-Allow-Headers", "Content-Type");
      res.header("Access-Control-Allow-Credentials", "true");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });
}
function setupBodyParsing(app2) {
  app2.use(
    express.json({
      limit: "50mb",
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );
  app2.use(express.urlencoded({ extended: false, limit: "50mb" }));
}
function setupRequestLogging(app2) {
  app2.use((req, res, next) => {
    const start = Date.now();
    const path2 = req.path;
    let capturedJsonResponse = void 0;
    const originalResJson = res.json;
    res.json = function(bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };
    res.on("finish", () => {
      if (!path2.startsWith("/api")) return;
      const duration = Date.now() - start;
      let logLine = `${req.method} ${path2} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    });
    next();
  });
}
function getAppName() {
  try {
    const appJsonPath = path.resolve(process.cwd(), "app.json");
    const appJsonContent = fs.readFileSync(appJsonPath, "utf-8");
    const appJson = JSON.parse(appJsonContent);
    return appJson.expo?.name || "App Landing Page";
  } catch {
    return "App Landing Page";
  }
}
function serveExpoManifest(platform, res) {
  const manifestPath = path.resolve(
    process.cwd(),
    "static-build",
    platform,
    "manifest.json"
  );
  if (!fs.existsSync(manifestPath)) {
    return res.status(404).json({ error: `Manifest not found for platform: ${platform}` });
  }
  res.setHeader("expo-protocol-version", "1");
  res.setHeader("expo-sfv-version", "0");
  res.setHeader("content-type", "application/json");
  const manifest = fs.readFileSync(manifestPath, "utf-8");
  res.send(manifest);
}
function serveLandingPage({
  req,
  res,
  landingPageTemplate,
  appName
}) {
  const forwardedProto = req.header("x-forwarded-proto");
  const protocol = forwardedProto || req.protocol || "https";
  const forwardedHost = req.header("x-forwarded-host");
  const host = forwardedHost || req.get("host");
  const baseUrl = `${protocol}://${host}`;
  const expsUrl = `${host}`;
  log(`baseUrl`, baseUrl);
  log(`expsUrl`, expsUrl);
  const html = landingPageTemplate.replace(/BASE_URL_PLACEHOLDER/g, baseUrl).replace(/EXPS_URL_PLACEHOLDER/g, expsUrl).replace(/APP_NAME_PLACEHOLDER/g, appName);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(html);
}
function configureExpoAndLanding(app2) {
  const templatePath = path.resolve(
    process.cwd(),
    "server",
    "templates",
    "landing-page.html"
  );
  const landingPageTemplate = fs.readFileSync(templatePath, "utf-8");
  const appName = getAppName();
  log("Serving static Expo files with dynamic manifest routing");
  app2.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    if (req.path !== "/" && req.path !== "/manifest") {
      return next();
    }
    const platform = req.header("expo-platform");
    if (platform && (platform === "ios" || platform === "android")) {
      return serveExpoManifest(platform, res);
    }
    if (req.path === "/") {
      return serveLandingPage({
        req,
        res,
        landingPageTemplate,
        appName
      });
    }
    next();
  });
  app2.use("/assets", express.static(path.resolve(process.cwd(), "assets")));
  app2.use(express.static(path.resolve(process.cwd(), "static-build")));
  log("Expo routing: Checking expo-platform header on / and /manifest");
}
function setupErrorHandler(app2) {
  app2.use((err, _req, res, next) => {
    const error = err;
    const status = error.status || error.statusCode || 500;
    const message = error.message || "Internal Server Error";
    console.error("Internal Server Error:", err);
    if (res.headersSent) {
      return next(err);
    }
    return res.status(status).json({ message });
  });
}
(async () => {
  app.get("/health", (_req, res) => {
    res.status(200).send("ok");
  });
  setupCors(app);
  setupBodyParsing(app);
  setupRequestLogging(app);
  configureExpoAndLanding(app);
  const server = await registerRoutes(app);
  setupErrorHandler(app);
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true
    },
    () => {
      log(`express server serving on port ${port}`);
    }
  );
})();
