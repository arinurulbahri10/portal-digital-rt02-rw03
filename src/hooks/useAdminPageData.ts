import { useMemo } from "react";
import type { Exception, Family } from "../types";
import { filterExceptions } from "../utils/familyFilters";

type AdminUser = {
  nama?: string | null;
  email?: string | null;
  role?: string | null;
};

type UseAdminPageDataInput<T extends AdminUser> = {
  adminUsers: T[];
  adminSearch: string;
  exceptions: Exception[];
  families: Family[];
  exceptionSearch: string;
  exceptionStatusFilter: string;
};

export function useAdminPageData<T extends AdminUser>({
  adminUsers,
  adminSearch,
  exceptions,
  families,
  exceptionSearch,
  exceptionStatusFilter,
}: UseAdminPageDataInput<T>) {
  const filteredAdminUsers = useMemo(() => {
    const query = adminSearch.trim().toLowerCase();
    return adminUsers.filter((user) =>
      !query || [user.nama, user.email, user.role].join(" ").toLowerCase().includes(query)
    );
  }, [adminUsers, adminSearch]);

  const filteredExceptions = useMemo(
    () => filterExceptions(exceptions, families, exceptionSearch, exceptionStatusFilter),
    [exceptions, families, exceptionSearch, exceptionStatusFilter]
  );

  return { filteredAdminUsers, filteredExceptions };
}
