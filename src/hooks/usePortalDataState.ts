import { useState } from "react";
import type { Bill, Cash, Category, Exception, Family, Payment, Period } from "../types";

/**
 * Owns the portal's loaded domain collections and account settings data.
 * Fetching and persistence remain in their dedicated services and loader hooks.
 */
export function usePortalDataState() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [cash, setCash] = useState<Cash[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [officers, setOfficers] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);

  return {
    families, setFamilies,
    periods, setPeriods,
    bills, setBills,
    cash, setCash,
    categories, setCategories,
    payments, setPayments,
    types, setTypes,
    exceptions, setExceptions,
    settings, setSettings,
    officers, setOfficers,
    adminUsers, setAdminUsers,
  };
}
