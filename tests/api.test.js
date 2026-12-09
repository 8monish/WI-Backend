import { beforeEach, expect, jest, test } from "@jest/globals";

process.env.JWT_SECRET = "test-jwt-secret";

const User = {
  aggregate: jest.fn(),
  countDocuments: jest.fn(),
  create: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
};
const bcrypt = { compare: jest.fn(), hash: jest.fn() };

jest.unstable_mockModule("../models/userModel.js", () => ({ default: User }));
jest.unstable_mockModule("bcrypt", () => ({ default: bcrypt }));

const { default: app } = await import("../app.js");
const { default: request } = await import("supertest");
const { default: jwt } = await import("jsonwebtoken");

const user = (role = "student", passwordHash = "hashed:secret123") => ({
  _id: { toString: () => "user-1" },
  name: "Alex",
  email: "alex@example.com",
  age: 20,
  role,
  passwordHash,
});
const tokenFor = (account) => jwt.sign({ sub: account._id.toString() }, process.env.JWT_SECRET);
const loginQuery = (account) => ({ select: jest.fn().mockResolvedValue(account) });

beforeEach(() => {
  jest.clearAllMocks();
  bcrypt.hash.mockImplementation(async (password) => `hashed:${password}`);
  bcrypt.compare.mockImplementation(async (password, hash) => hash === `hashed:${password}`);
});

test("Register accepts valid details and rejects invalid details", async () => {
  User.findOne.mockResolvedValue(null);
  User.create.mockImplementation(async (details) => user("student", details.passwordHash));

  const valid = await request(app).post("/api/auth/register").send({
    name: "Alex",
    email: "alex@example.com",
    age: 20,
    password: "secret123",
    role: "admin",
  });
  const invalid = await request(app).post("/api/auth/register").send({ email: "bad" });

  expect(valid.status).toBe(201);
  expect(valid.body.user.role).toBe("student");
  expect(valid.body.user).not.toHaveProperty("passwordHash");
  expect(invalid.status).toBe(400);
});

test("Login accepts valid credentials and rejects invalid credentials", async () => {
  User.findOne
    .mockReturnValueOnce(loginQuery(user()))
    .mockReturnValueOnce(loginQuery(user()));

  const valid = await request(app).post("/api/auth/login").send({
    email: "alex@example.com",
    password: "secret123",
  });
  const invalid = await request(app).post("/api/auth/login").send({
    email: "alex@example.com",
    password: "wrong",
  });

  expect(valid.status).toBe(200);
  expect(jwt.verify(valid.body.token, process.env.JWT_SECRET).sub).toBe("user-1");
  expect(invalid.status).toBe(401);
});

test("Dashboard returns data for a signed-in user and rejects unauthenticated requests", async () => {
  User.findById.mockResolvedValue(user());
  User.countDocuments.mockResolvedValue(1);

  const valid = await request(app)
    .get("/api/dashboard")
    .set("Authorization", `Bearer ${tokenFor(user())}`);
  const invalid = await request(app).get("/api/dashboard");

  expect(valid.status).toBe(200);
  expect(valid.body.totalUsers).toBe(1);
  expect(invalid.status).toBe(401);
});

test("Analytics allows admins and rejects students", async () => {
  User.findById.mockResolvedValueOnce(user("admin")).mockResolvedValueOnce(user());
  User.aggregate.mockResolvedValue([{ _id: "student", count: 1 }]);

  const admin = await request(app)
    .get("/api/analytics")
    .set("Authorization", `Bearer ${tokenFor(user("admin"))}`);
  const student = await request(app)
    .get("/api/analytics")
    .set("Authorization", `Bearer ${tokenFor(user())}`);

  expect(admin.status).toBe(200);
  expect(admin.body.totalUsers).toBe(1);
  expect(student.status).toBe(403);
});
