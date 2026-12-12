import React, { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminShell from "./components/AdminShell";
import DeliveryShell from "./components/DeliveryShell";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { PwaProvider } from "./context/PwaContext";
import InstallAppModal from "./components/InstallAppModal";
import PwaStatusBanner from "./components/PwaStatusBanner";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const Login = lazy(() => import("./pages/Login"));
const TrackOrder = lazy(() => import("./pages/TrackOrder"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const DeliveryDashboard = lazy(() => import("./pages/DeliveryDashboard"));
const CreateOrder = lazy(() => import("./pages/CreateOrder"));
const Orders = lazy(() => import("./pages/Orders"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const UsersPage = lazy(() => import("./pages/UsersPage"));
const SettlementsPage = lazy(() => import("./pages/SettlementsPage"));
const ZonesPage = lazy(() => import("./pages/ZonesPage"));
const RequestOrder = lazy(() => import("./pages/RequestOrder"));
const InventoryPage = lazy(() => import("./pages/InventoryPage"));
const CustomersPage = lazy(() => import("./pages/CustomersPage"));
const ReportsPage = lazy(() => import("./pages/ReportsPage"));
const ReturnsPage = lazy(() => import("./pages/ReturnsPage"));
const CouponsPage = lazy(() => import("./pages/CouponsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const SubscriptionsPage = lazy(() => import("./pages/SubscriptionsPage"));
const B2BAccountsPage = lazy(() => import("./pages/B2BAccountsPage"));
const TicketsPage = lazy(() => import("./pages/TicketsPage"));
const VehiclesPage = lazy(() => import("./pages/VehiclesPage"));
const FleetRadarPage = lazy(() => import("./pages/FleetRadarPage"));
const SuppliersPage = lazy(() => import("./pages/SuppliersPage"));
const IncidentsPage = lazy(() => import("./pages/IncidentsPage"));
const FeedbackPage = lazy(() => import("./pages/FeedbackPage"));
const SopPage = lazy(() => import("./pages/SopPage"));
const AssetsPage = lazy(() => import("./pages/AssetsPage"));
const DispatchPlannerPage = lazy(() => import("./pages/DispatchPlannerPage"));
const PublicCatalog = lazy(() => import("./pages/PublicCatalog"));
const AutomationRulesPage = lazy(() => import("./pages/AutomationRulesPage"));
const LeavesPage = lazy(() => import("./pages/LeavesPage"));
const TransfersPage = lazy(() => import("./pages/TransfersPage"));
const RxVaultPage = lazy(() => import("./pages/RxVaultPage"));
const EodChecklistPage = lazy(() => import("./pages/EodChecklistPage"));
const ControlledDrugPage = lazy(() => import("./pages/ControlledDrugPage"));
const ColdStoragePage = lazy(() => import("./pages/ColdStoragePage"));
const LabSamplesPage = lazy(() => import("./pages/LabSamplesPage"));
const DoctorsPage = lazy(() => import("./pages/DoctorsPage"));
const HelpCenterPage = lazy(() => import("./pages/HelpCenterPage"));
const AdherencePage = lazy(() => import("./pages/AdherencePage"));
const RecallsPage = lazy(() => import("./pages/RecallsPage"));
const DisposalPage = lazy(() => import("./pages/DisposalPage"));
const StatRelayPage = lazy(() => import("./pages/StatRelayPage"));
const KeyCustodyPage = lazy(() => import("./pages/KeyCustodyPage"));
const CalibrationsPage = lazy(() => import("./pages/CalibrationsPage"));
const RentalsPage = lazy(() => import("./pages/RentalsPage"));
const AdrReportsPage = lazy(() => import("./pages/AdrReportsPage"));
const ConsultsPage = lazy(() => import("./pages/ConsultsPage"));
const CredentialsPage = lazy(() => import("./pages/CredentialsPage"));
const CoolingPrepPage = lazy(() => import("./pages/CoolingPrepPage"));
const StatementsPage = lazy(() => import("./pages/StatementsPage"));
const PowerBackupPage = lazy(() => import("./pages/PowerBackupPage"));
const CapaPage = lazy(() => import("./pages/CapaPage"));
const BackordersPage = lazy(() => import("./pages/BackordersPage"));
const VendorBillsPage = lazy(() => import("./pages/VendorBillsPage"));
const ZoneSlaPage = lazy(() => import("./pages/ZoneSlaPage"));
const ShiftAuditPage = lazy(() => import("./pages/ShiftAuditPage"));
const MembershipsPage = lazy(() => import("./pages/MembershipsPage"));
const VaultAuditsPage = lazy(() => import("./pages/VaultAuditsPage"));
const RiderAdjustmentsPage = lazy(() => import("./pages/RiderAdjustmentsPage"));
const InteractionsPage = lazy(() => import("./pages/InteractionsPage"));
const ContractsPage = lazy(() => import("./pages/ContractsPage"));
const PackagingProfilesPage = lazy(() => import("./pages/PackagingProfilesPage"));
const PpeIssuePage = lazy(() => import("./pages/PpeIssuePage"));
const SpoilageClaimsPage = lazy(() => import("./pages/SpoilageClaimsPage"));
const HygieneAuditsPage = lazy(() => import("./pages/HygieneAuditsPage"));
const QuotasPage = lazy(() => import("./pages/QuotasPage"));
const HolidaysPage = lazy(() => import("./pages/HolidaysPage"));
const TrainingPage = lazy(() => import("./pages/TrainingPage"));
const AdminPnlPage = lazy(() => import("./pages/AdminPnlPage"));
const DeliveryRoutePage = lazy(() => import("./pages/DeliveryRoutePage"));
const DeliveryGearPage = lazy(() => import("./pages/DeliveryGearPage"));
const DeliveryPerformancePage = lazy(() => import("./pages/DeliveryPerformancePage"));
const DeliveryScannerPage = lazy(() => import("./pages/DeliveryScannerPage"));

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center text-slate-300">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-violet-500/20 border-t-violet-500 animate-spin" />
        <p className="text-xs uppercase tracking-[0.25em] font-bold text-slate-400">
          Loading HubCenter...
        </p>
      </div>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <PwaProvider>
        <Router>
          <Suspense fallback={<PageLoader />}>
            <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/catalog" element={<PublicCatalog />} />
            <Route path="/help" element={<HelpCenterPage />} />
            <Route path="/request-order" element={<RequestOrder />} />
            <Route path="/track" element={<TrackOrder />} />
            <Route path="/track/:orderId" element={<TrackOrder />} />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <AdminDashboard />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/create"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <CreateOrder />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/orders"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <Orders />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/users"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <UsersPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/settlements"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <SettlementsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/zones"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ZonesPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/inventory"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <InventoryPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/customers"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <CustomersPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ReportsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/returns"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ReturnsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/coupons"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <CouponsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <SettingsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/subscriptions"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <SubscriptionsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/b2b"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <B2BAccountsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/tickets"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <TicketsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/vehicles"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <VehiclesPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/live-map"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <FleetRadarPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/suppliers"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <SuppliersPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/incidents"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <IncidentsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/feedback"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <FeedbackPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/sop"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <SopPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/assets"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <AssetsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/planner"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <DispatchPlannerPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/automation"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <AutomationRulesPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/leaves"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <LeavesPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/transfers"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <TransfersPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/rx-vault"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <RxVaultPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/eod"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <EodChecklistPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/controlled-log"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ControlledDrugPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/cold-storage"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ColdStoragePage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/lab-samples"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <LabSamplesPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/doctors"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <DoctorsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/adherence"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <AdherencePage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/recalls"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <RecallsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/disposal"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <DisposalPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/stat-relay"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <StatRelayPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/key-custody"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <KeyCustodyPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/calibrations"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <CalibrationsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/rentals"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <RentalsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/adr"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <AdrReportsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/consults"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ConsultsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/credentials"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <CredentialsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/cooling-prep"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <CoolingPrepPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/statements"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <StatementsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/power-log"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <PowerBackupPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/capa"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <CapaPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/backorders"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <BackordersPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/vendor-bills"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <VendorBillsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/zone-sla"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ZoneSlaPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/shift-audit"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ShiftAuditPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/memberships"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <MembershipsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/vault-audits"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <VaultAuditsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/rider-adjustments"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <RiderAdjustmentsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/interactions"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <InteractionsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/contracts"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <ContractsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/packaging-profiles"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <PackagingProfilesPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/ppe-issue"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <PpeIssuePage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/spoilage-claims"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <SpoilageClaimsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/hygiene-audits"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <HygieneAuditsPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/quotas"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <QuotasPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/holidays"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <HolidaysPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/training"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <TrainingPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/pnl"
              element={
                <ProtectedRoute role="admin">
                  <AdminShell>
                    <AdminPnlPage />
                  </AdminShell>
                </ProtectedRoute>
              }
            />

            {/* Delivery Routes */}
            <Route
              path="/delivery"
              element={
                <ProtectedRoute role="delivery">
                  <DeliveryShell>
                    <DeliveryDashboard />
                  </DeliveryShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/delivery/orders"
              element={
                <ProtectedRoute role="delivery">
                  <DeliveryShell>
                    <MyOrders />
                  </DeliveryShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/delivery/route"
              element={
                <ProtectedRoute role="delivery">
                  <DeliveryShell>
                    <DeliveryRoutePage />
                  </DeliveryShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/delivery/gear"
              element={
                <ProtectedRoute role="delivery">
                  <DeliveryShell>
                    <DeliveryGearPage />
                  </DeliveryShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/delivery/earnings"
              element={
                <ProtectedRoute role="delivery">
                  <DeliveryShell>
                    <SettlementsPage />
                  </DeliveryShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/delivery/sop"
              element={
                <ProtectedRoute role="delivery">
                  <DeliveryShell>
                    <SopPage />
                  </DeliveryShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/delivery/performance"
              element={
                <ProtectedRoute role="delivery">
                  <DeliveryShell>
                    <DeliveryPerformancePage />
                  </DeliveryShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/delivery/scanner"
              element={
                <ProtectedRoute role="delivery">
                  <DeliveryShell>
                    <DeliveryScannerPage />
                  </DeliveryShell>
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <InstallAppModal />
        <PwaStatusBanner />
      </Router>
    </PwaProvider>
    </ErrorBoundary>
  );
}

export default App;
