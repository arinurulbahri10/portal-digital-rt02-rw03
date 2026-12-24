import type { FormEventHandler, ReactNode } from "react";
import type { Bill, Family, ImportRow, Payment, Role } from "../types";
import { FamilyPageToolbar } from "./FamilyPageToolbar";
import { FamilyFormPanel, type FamilyFormValues } from "./FamilyFormPanel";
import { FamilyImportPreviewPanel } from "./FamilyImportPreviewPanel";
import { FamilyResponsiveList } from "./FamilyResponsiveList";
import { FamilyDetailPanel } from "./FamilyDetailPanel";
import { canManageFamilies, canImportExportFamilies } from "../auth/roleAccess";

type Props = {
  role: Role | null;
  search: string;
  onSearchChange: (value: string) => void;
  advancedOpen: boolean;
  onToggleAdvanced: () => void;
  familyFilter: "semua" | "aktif" | "pengecualian";
  onFamilyFilterChange: (value: "semua" | "aktif" | "pengecualian") => void;
  housingFilter: string;
  onHousingFilterChange: (value: string) => void;
  onDownloadTemplate: () => void;
  onPreviewImport: (file: File) => void;
  onExport: () => void;
  onAdd: () => void;
  importFileName: string;
  importRows: ImportRow[];
  importErrors: string[];
  importDuplicateRows: string[];
  importing: boolean;
  onCloseImport: () => void;
  onImport: () => void;
  renderTable: (headers: string[], rows: ReactNode) => ReactNode;
  showFamilyForm: boolean;
  editingFamily: boolean;
  familyForm: FamilyFormValues;
  onFamilyFieldChange: (field: keyof FamilyFormValues, value: string) => void;
  onFamilySubmit: FormEventHandler<HTMLFormElement>;
  onFamilyCancel: () => void;
  families: Family[];
  filteredFamilies: Family[];
  activeExceptionIds: Set<number>;
  expandedFamilyActions: string | null;
  onExpandedFamilyActionsChange: (value: string | null | ((current: string | null) => string | null)) => void;
  onSelectFamily: (id: number) => void;
  onEditFamily: (family: Family) => void;
  onDeleteFamily: (id: string, name: string) => void;
  onAddFamily: () => void;
  onResetFilters: () => void;
  activeFamilyCount: number;
  exceptionFamilyCount: number;
  selectedFamily: Family | null;
  selectedFamilyBills: Bill[];
  selectedFamilyPayments: Payment[];
  selectedFamilyBilled: number;
  selectedFamilyPaid: number;
  selectedFamilyRemaining: number;
  paidByBill: Record<number, number>;
  periodName: (periodId: number) => string;
  remainingForBill: (bill: Bill) => number;
  onCloseDetail: () => void;
};

export function FamilyManagementPage({
  role,
  search,
  onSearchChange,
  advancedOpen,
  onToggleAdvanced,
  familyFilter,
  onFamilyFilterChange,
  housingFilter,
  onHousingFilterChange,
  onDownloadTemplate,
  onPreviewImport,
  onExport,
  onAdd,
  importFileName,
  importRows,
  importErrors,
  importDuplicateRows,
  importing,
  onCloseImport,
  onImport,
  renderTable,
  showFamilyForm,
  editingFamily,
  familyForm,
  onFamilyFieldChange,
  onFamilySubmit,
  onFamilyCancel,
  families,
  filteredFamilies,
  activeExceptionIds,
  expandedFamilyActions,
  onExpandedFamilyActionsChange,
  onSelectFamily,
  onEditFamily,
  onDeleteFamily,
  onAddFamily,
  onResetFilters,
  activeFamilyCount,
  exceptionFamilyCount,
  selectedFamily,
  selectedFamilyBills,
  selectedFamilyPayments,
  selectedFamilyBilled,
  selectedFamilyPaid,
  selectedFamilyRemaining,
  paidByBill,
  periodName,
  remainingForBill,
  onCloseDetail,
}: Props) {
  return (
    <>
      <section className="panel">
          <FamilyPageToolbar
            role={role}
            search={search}
            onSearchChange={onSearchChange}
            advancedOpen={advancedOpen}
            onToggleAdvanced={onToggleAdvanced}
            familyFilter={familyFilter}
            onFamilyFilterChange={onFamilyFilterChange}
            housingFilter={housingFilter}
            onHousingFilterChange={onHousingFilterChange}
            onDownloadTemplate={onDownloadTemplate}
            onPreviewImport={onPreviewImport}
            onExport={onExport}
            onAdd={onAdd}
          />
          {canImportExportFamilies(role) && importFileName && (
            <FamilyImportPreviewPanel
              fileName={importFileName}
              rows={importRows}
              errors={importErrors}
              duplicateRows={importDuplicateRows}
              importing={importing}
              onClose={onCloseImport}
              onImport={onImport}
              renderTable={renderTable}
            />
          )}
          {canManageFamilies(role) && showFamilyForm && (
            <FamilyFormPanel
              editing={editingFamily}
              values={familyForm}
              onFieldChange={onFamilyFieldChange}
              onSubmit={onFamilySubmit}
              onCancel={onFamilyCancel}
            />
          )}
          <FamilyResponsiveList
            families={families}
            filteredFamilies={filteredFamilies}
            role={role}
            activeExceptionIds={activeExceptionIds}
            expandedFamilyActions={expandedFamilyActions}
            onExpandedFamilyActionsChange={onExpandedFamilyActionsChange}
            onSelectFamily={onSelectFamily}
            onEditFamily={onEditFamily}
            onDeleteFamily={onDeleteFamily}
            onAddFamily={onAddFamily}
            onResetFilters={onResetFilters}
            activeFamilyCount={activeFamilyCount}
            exceptionFamilyCount={exceptionFamilyCount}
            renderTable={renderTable}
          />
      </section>
      {selectedFamily && (
        <FamilyDetailPanel
          family={selectedFamily}
          bills={selectedFamilyBills}
          payments={selectedFamilyPayments}
          totalBilled={selectedFamilyBilled}
          totalPaid={selectedFamilyPaid}
          remaining={selectedFamilyRemaining}
          paidByBill={paidByBill}
          periodName={periodName}
          remainingForBill={remainingForBill}
          onClose={onCloseDetail}
        />
      )}
    </>
  );
}
