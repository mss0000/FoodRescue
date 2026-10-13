import { Routes, Route } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { PortalGuard } from '../components/auth/PortalGuard';

import Landing from '../features/home/pages/Landing';
import ImpactPage from '../features/reports/pages/Impact';
import Login from '../features/auth/pages/Login';
import Register from '../features/auth/pages/Register';
import RecipientRegistration from '../features/auth/pages/RecipientRegistration';
import VolunteerApplication from '../features/auth/pages/VolunteerApplication';
import PasswordReset from '../features/auth/pages/PasswordReset';

import DonorDashboard from '../features/donor/pages/Dashboard';
import CreateDonation from '../features/donor/pages/CreateDonation';
import DonorDonations from '../features/donor/pages/Donations';
import DonationDetails from '../features/donor/pages/DonationDetails';

import NgoDashboard from '../features/ngo/pages/Dashboard';
import NgoDonations from '../features/ngo/pages/Donations';
import NgoInventory from '../features/ngo/pages/Inventory';
import NgoOrganisations from '../features/ngo/pages/Organisations';
import NgoVolunteerApplications from '../features/ngo/pages/VolunteerApplications';
import NgoAllocations from '../features/ngo/pages/Allocations';
import NgoLogistics from '../features/ngo/pages/Logistics';
import NgoMarketplace from '../features/ngo/pages/Marketplace';

import OrgDashboard from '../features/organisations/pages/Dashboard';
import OrgRequests from '../features/organisations/pages/Requests';

import VolunteerDashboard from '../features/volunteer/pages/Dashboard';
import VolunteerTasks from '../features/volunteer/pages/Tasks';

import Browse from '../features/marketplace/pages/Browse';
import AdminDashboard from '../features/admin/pages/Dashboard';

export function AppRoutes() {
  return (
    <AppLayout>
      <Routes>
        {/* Public Landing & Impact */}
        <Route path="/" element={<Landing />} />
        <Route path="/impact" element={<ImpactPage />} />
        <Route path="/marketplace" element={<Browse />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/organisation" element={<RecipientRegistration />} />
        <Route path="/volunteer-application" element={<VolunteerApplication />} />
        <Route path="/password-reset" element={<PasswordReset />} />

        {/* Donor Portal */}
        <Route path="/donor" element={
          <PortalGuard requiredRole="DONOR" portalName="Donor Portal"><DonorDashboard /></PortalGuard>
        } />
        <Route path="/donor/donations/new" element={
          <PortalGuard requiredRole="DONOR" portalName="Donor Portal"><CreateDonation /></PortalGuard>
        } />
        <Route path="/donor/donations" element={
          <PortalGuard requiredRole="DONOR" portalName="Donor Portal"><DonorDonations /></PortalGuard>
        } />
        <Route path="/donor/donations/:id" element={
          <PortalGuard requiredRole="DONOR" portalName="Donor Portal"><DonationDetails /></PortalGuard>
        } />

        {/* NGO Control Hub */}
        <Route path="/ngo" element={
          <PortalGuard requiredRole="CENTRAL_NGO" portalName="NGO Control Hub"><NgoDashboard /></PortalGuard>
        } />
        <Route path="/ngo/donations" element={
          <PortalGuard requiredRole="CENTRAL_NGO" portalName="NGO Control Hub"><NgoDonations /></PortalGuard>
        } />
        <Route path="/ngo/inventory" element={
          <PortalGuard requiredRole="CENTRAL_NGO" portalName="NGO Control Hub"><NgoInventory /></PortalGuard>
        } />
        <Route path="/ngo/organisations" element={
          <PortalGuard requiredRole="CENTRAL_NGO" portalName="NGO Control Hub"><NgoOrganisations /></PortalGuard>
        } />
        <Route path="/ngo/volunteers" element={
          <PortalGuard requiredRole="CENTRAL_NGO" portalName="NGO Control Hub"><NgoVolunteerApplications /></PortalGuard>
        } />
        <Route path="/ngo/allocations" element={
          <PortalGuard requiredRole="CENTRAL_NGO" portalName="NGO Control Hub"><NgoAllocations /></PortalGuard>
        } />
        <Route path="/ngo/logistics" element={
          <PortalGuard requiredRole="CENTRAL_NGO" portalName="NGO Control Hub"><NgoLogistics /></PortalGuard>
        } />
        <Route path="/ngo/marketplace" element={
          <PortalGuard requiredRole="CENTRAL_NGO" portalName="NGO Control Hub"><NgoMarketplace /></PortalGuard>
        } />

        {/* Registered Organisation Hub */}
        <Route path="/organisation" element={
          <PortalGuard requiredRole="REGISTERED_ORGANISATION" portalName="Organisation Portal"><OrgDashboard /></PortalGuard>
        } />
        <Route path="/organisation/requests" element={
          <PortalGuard requiredRole="REGISTERED_ORGANISATION" portalName="Organisation Portal"><OrgRequests /></PortalGuard>
        } />

        {/* Volunteer Portal */}
        <Route path="/volunteer" element={
          <PortalGuard requiredRole="VOLUNTEER" portalName="Volunteer Portal"><VolunteerDashboard /></PortalGuard>
        } />
        <Route path="/volunteer/tasks" element={
          <PortalGuard requiredRole="VOLUNTEER" portalName="Volunteer Portal"><VolunteerTasks /></PortalGuard>
        } />

        {/* Platform Admin */}
        <Route path="/admin" element={
          <PortalGuard requiredRole="PLATFORM_ADMIN" portalName="Admin Portal"><AdminDashboard /></PortalGuard>
        } />
      </Routes>
    </AppLayout>
  );
}
