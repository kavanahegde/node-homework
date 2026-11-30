const { userSchema } = require("../validation/userSchema");
const { taskSchema, patchTaskSchema } = require("../validation/taskSchema");

describe("user object validation tests", () => {
  it("1. doesn't permit a trivial password", () => {
    const { error } = userSchema.validate(
      { name: "Bob", email: "bob@sample.com", password: "password" },
      { abortEarly: false },
    );
    expect(
      error.details.find((detail) => detail.context.key == "password"),
    ).toBeDefined();
  });

  it("2. requires an email", () => {
    const { error } = userSchema.validate({
      name: "Bob",
      password: "Pa$$word20",
    });
    expect(error).toBeDefined();
  });

  it("3. does not accept an invalid email", () => {
    const { error } = userSchema.validate({
      name: "Bob",
      email: "not-an-email",
      password: "Pa$$word20",
    });
    expect(error).toBeDefined();
  });

  it("4. requires a password", () => {
    const { error } = userSchema.validate({
      name: "Bob",
      email: "bob@sample.com",
    });
    expect(error).toBeDefined();
  });

  it("5. requires a name", () => {
    const { error } = userSchema.validate({
      email: "bob@sample.com",
      password: "Pa$$word20",
    });
    expect(error).toBeDefined();
  });

  it("6. requires a valid name between 3 and 30 characters", () => {
    const { error } = userSchema.validate({
      name: "Bo",
      email: "bob@sample.com",
      password: "Pa$$word20",
    });
    expect(error).toBeDefined();
  });

  it("7. accepts a valid user object", () => {
    const { error } = userSchema.validate({
      name: "Bob",
      email: "bob@sample.com",
      password: "Pa$$word20",
    });
    expect(error).toBeFalsy();
  });
});

describe("task object validation tests", () => {
  it("8. requires a title", () => {
    const { error } = taskSchema.validate({});
    expect(error).toBeDefined();
  });

  it("9. requires a valid isCompleted value when specified", () => {
    const { error } = taskSchema.validate({
      title: "My task",
      isCompleted: "yes",
    });
    expect(error).toBeDefined();
  });

  it("10. defaults isCompleted to false when not specified", () => {
    const { value } = taskSchema.validate({ title: "My task" });
    expect(value.isCompleted).toBe(false);
  });

  it("11. keeps isCompleted true when specified as true", () => {
    const { value } = taskSchema.validate({
      title: "My task",
      isCompleted: true,
    });
    expect(value.isCompleted).toBe(true);
  });
});

describe("patchTaskSchema validation tests", () => {
  it("12. does not require a title", () => {
    const { error } = patchTaskSchema.validate({ isCompleted: true });
    expect(error).toBeFalsy();
  });

  it("13. leaves isCompleted undefined when not provided", () => {
    const { value } = patchTaskSchema.validate({ title: "Updated task" });
    expect(value.isCompleted).toBeUndefined();
  });
});
