import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface TaskEntry {
    id: bigint;
    title: string;
    date: string;
    done: boolean;
    createdAt: bigint;
    description: string;
    category: string;
}
export interface UserProfile {
    name: string;
    role: string;
    email: string;
    company: string;
    mobile: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addCustomCategory(category: string): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createTask(title: string, description: string, date: string, category: string): Promise<bigint>;
    deleteCustomCategory(category: string): Promise<void>;
    deleteTask(taskId: bigint): Promise<void>;
    generatePasswordResetOtp(email: string): Promise<{ ok: string } | { err: string }>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCustomCategories(): Promise<Array<string>>;
    getTask(taskId: bigint): Promise<{
        id: bigint;
        title: string;
        date: string;
        done: boolean;
        createdAt: bigint;
        description: string;
        category: string;
    }>;
    getTasks(arg0: {
        date?: string;
        category?: string;
    }): Promise<Array<TaskEntry>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    linkEmailProfile(email: string, passwordHash: string): Promise<{ ok: null } | { err: string }>;
    registerEmailUser(email: string, passwordHash: string, profile: UserProfile): Promise<{ ok: null } | { err: string }>;
    resetPasswordWithOtp(email: string, otp: string, newPasswordHash: string): Promise<{ ok: null } | { err: string }>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    toggleDone(taskId: bigint): Promise<void>;
    updateTask(taskId: bigint, title: string, description: string, date: string, category: string): Promise<void>;
    verifyEmailPassword(email: string, passwordHash: string): Promise<{ ok: null } | { err: string }>;
}
