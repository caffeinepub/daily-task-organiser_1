import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Order "mo:core/Order";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";


actor {
  // Persistent fields
  let accessControlState = AccessControl.initState();
  let userProfiles = Map.empty<Principal, UserProfile>();
  let state = Map.empty<Principal, List.List<TaskEntry>>();
  let customCategories = Map.empty<Principal, Set.Set<Text>>();
  let nextTaskIds = Map.empty<Principal, Nat>();

  // Email/password auth stores
  let emailCredentials = Map.empty<Text, Text>(); // email -> sha256 password hash
  let emailProfiles = Map.empty<Text, UserProfile>(); // email -> profile
  let passwordResetOtps = Map.empty<Text, OtpEntry>(); // email -> otp entry

  include MixinAuthorization(accessControlState);

  // Type definitions
  type TaskEntry = {
    id : Nat;
    title : Text;
    description : Text;
    date : Text;
    category : Text;
    done : Bool;
    createdAt : Int;
  };

  public type UserProfile = {
    name : Text;
    mobile : Text;
    email : Text;
    company : Text;
    role : Text;
  };

  type OtpEntry = {
    otp : Text;
    expiresAt : Int;
  };

  module TaskEntry {
    public func compare(task1 : TaskEntry, task2 : TaskEntry) : Order.Order {
      Nat.compare(task1.id, task2.id);
    };
  };

  // ---- Email/password auth functions ----

  // Register a new user account (anonymous callable)
  public shared func registerEmailUser(email : Text, passwordHash : Text, profile : UserProfile) : async { #ok; #err : Text } {
    if (email == "") { return #err("Email is required") };
    if (passwordHash == "") { return #err("Password is required") };
    switch (emailCredentials.get(email)) {
      case (?_) { return #err("An account with this email already exists") };
      case (null) {
        emailCredentials.add(email, passwordHash);
        emailProfiles.add(email, profile);
        #ok
      };
    };
  };

  // Verify email + password credentials (anonymous callable)
  public query func verifyEmailPassword(email : Text, passwordHash : Text) : async { #ok; #err : Text } {
    switch (emailCredentials.get(email)) {
      case (null) { #err("Invalid email or password") };
      case (?storedHash) {
        if (storedHash == passwordHash) { #ok }
        else { #err("Invalid email or password") };
      };
    };
  };

  // Link email profile to caller's II principal (called after II login)
  public shared ({ caller }) func linkEmailProfile(email : Text, passwordHash : Text) : async { #ok; #err : Text } {
    if (caller.isAnonymous()) { return #err("Not authenticated") };
    switch (emailCredentials.get(email)) {
      case (null) { return #err("Account not found") };
      case (?storedHash) {
        if (storedHash != passwordHash) { return #err("Invalid credentials") };
        switch (emailProfiles.get(email)) {
          case (null) { return #err("Profile not found") };
          case (?profile) {
            userProfiles.add(caller, profile);
            #ok
          };
        };
      };
    };
  };

  // Generate password reset OTP (anonymous callable, returns OTP for demo)
  public shared func generatePasswordResetOtp(email : Text) : async { #ok : Text; #err : Text } {
    switch (emailCredentials.get(email)) {
      case (null) { return #err("No account found with this email") };
      case (?_) {
        let t = Time.now();
        let tNat = Int.abs(t);
        let otpNum = tNat % 900000 + 100000;
        let otp = otpNum.toText();
        passwordResetOtps.add(email, { otp; expiresAt = t + 300_000_000_000 });
        #ok(otp)
      };
    };
  };

  // Reset password using OTP (anonymous callable)
  public shared func resetPasswordWithOtp(email : Text, otp : Text, newPasswordHash : Text) : async { #ok; #err : Text } {
    switch (passwordResetOtps.get(email)) {
      case (null) { return #err("No OTP requested for this email") };
      case (?entry) {
        if (entry.otp == "") { return #err("OTP has already been used. Please request a new one.") };
        if (Time.now() > entry.expiresAt) {
          passwordResetOtps.add(email, { otp = ""; expiresAt = 0 });
          return #err("OTP has expired. Please request a new one.");
        };
        if (otp != entry.otp) {
          return #err("Incorrect OTP. Please try again.");
        };
        emailCredentials.add(email, newPasswordHash);
        // Update profile store password (not stored, just invalidate OTP)
        passwordResetOtps.add(email, { otp = ""; expiresAt = 0 });
        #ok
      };
    };
  };

  // ---- User Profile Management ----

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Helper functions
  func getNextTaskId(user : Principal) : Nat {
    let currentId = switch (nextTaskIds.get(user)) {
      case (null) { 1 };
      case (?id) { id };
    };
    nextTaskIds.add(user, currentId + 1);
    currentId;
  };

  func findTaskById(tasks : List.List<TaskEntry>, taskId : Nat) : ?TaskEntry {
    tasks.find(func(task) { task.id == taskId });
  };

  // Task management
  public shared ({ caller }) func createTask(title : Text, description : Text, date : Text, category : Text) : async Nat {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to create a task");
    };
    if (title.size() <= 0) {
      Runtime.trap("Title cannot be empty");
    };

    let taskId = getNextTaskId(caller);
    let task : TaskEntry = {
      id = taskId;
      title;
      description;
      date;
      category;
      createdAt = Time.now();
      done = false;
    };

    let tasks = switch (state.get(caller)) {
      case (null) { List.empty<TaskEntry>() };
      case (?t) { t };
    };
    tasks.add(task);
    state.add(caller, tasks);
    taskId;
  };

  public shared ({ caller }) func updateTask(taskId : Nat, title : Text, description : Text, date : Text, category : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to update tasks");
    };

    let tasks = switch (state.get(caller)) {
      case (null) { Runtime.trap("Task does not exist") };
      case (?t) { t };
    };

    let taskExists = findTaskById(tasks, taskId);
    if (taskExists == null) {
      Runtime.trap("Task does not exist");
    };

    let updatedTasks = tasks.map<TaskEntry, TaskEntry>(
      func(task) {
        if (task.id == taskId) {
          { task with title; description; date; category };
        } else {
          task;
        };
      }
    );
    state.add(caller, updatedTasks);
  };

  public shared ({ caller }) func deleteTask(taskId : Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to delete a task");
    };

    let tasks = switch (state.get(caller)) {
      case (null) { Runtime.trap("Task does not exist") };
      case (?t) { t };
    };

    let taskExists = findTaskById(tasks, taskId);
    if (taskExists == null) {
      Runtime.trap("Task does not exist");
    };

    let filteredTasks = tasks.filter(func(task) { task.id != taskId });
    state.add(caller, filteredTasks);
  };

  public query ({ caller }) func getTask(taskId : Nat) : async {
    id : Nat;
    title : Text;
    description : Text;
    date : Text;
    category : Text;
    done : Bool;
    createdAt : Int;
  } {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to view tasks");
    };

    switch (state.get(caller)) {
      case (null) { Runtime.trap("Task does not exist") };
      case (?userTasks) {
        let task = findTaskById(userTasks, taskId);
        switch (task) {
          case (null) { Runtime.trap("Task does not exist") };
          case (?t) { t };
        };
      };
    };
  };

  public shared ({ caller }) func toggleDone(taskId : Nat) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to toggle task status");
    };

    let tasks = switch (state.get(caller)) {
      case (null) { Runtime.trap("Task does not exist") };
      case (?t) { t };
    };

    let taskExists = findTaskById(tasks, taskId);
    if (taskExists == null) {
      Runtime.trap("Task does not exist");
    };

    let updatedTasks = tasks.map<TaskEntry, TaskEntry>(
      func(task) {
        if (task.id == taskId) {
          { task with done = not task.done };
        } else {
          task;
        };
      }
    );
    state.add(caller, updatedTasks);
  };

  // Task filtering
  public query ({ caller }) func getTasks({ category : ?Text; date : ?Text }) : async [TaskEntry] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to view tasks");
    };

    let categoryFilter = switch (category) {
      case (?c) { c };
      case (null) { "" };
    };
    let dateFilter = switch (date) {
      case (?d) { d };
      case (null) { "" };
    };

    switch (state.get(caller)) {
      case (null) { [] };
      case (?userTasks) {
        let filtered = userTasks.filter(
          func(task) {
            (categoryFilter == "" or task.category == categoryFilter) and (dateFilter == "" or task.date == dateFilter);
          }
        );
        filtered.toArray().sort();
      };
    };
  };

  // Custom categories
  public shared ({ caller }) func addCustomCategory(category : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to add custom categories");
    };

    if (category == "" or category == "ALL TASKS" or category == "PENDING" or category == "COMPLETED" or category == "IMPORTANT" or category == "URGENT") {
      Runtime.trap("Invalid category name");
    };

    let categories = switch (customCategories.get(caller)) {
      case (null) { Set.empty<Text>() };
      case (?cats) { cats };
    };

    if (categories.contains(category)) {
      Runtime.trap("Category already exists");
    };

    categories.add(category);
    customCategories.add(caller, categories);
  };

  public query ({ caller }) func getCustomCategories() : async [Text] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to view custom categories");
    };

    switch (customCategories.get(caller)) {
      case (null) { [] };
      case (?cats) { cats.toArray().sort() };
    };
  };

  public shared ({ caller }) func deleteCustomCategory(category : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: You must be logged in to delete custom categories");
    };

    let categories = switch (customCategories.get(caller)) {
      case (null) { Runtime.trap("Category does not exist") };
      case (?cats) { cats };
    };

    categories.remove(category);
    customCategories.add(caller, categories);
  };
};
