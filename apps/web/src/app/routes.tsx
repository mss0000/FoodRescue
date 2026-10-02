import { Routes, Route } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';

import Landing from '../features/home/pages/Landing';
import ImpactPage from '../features/reports/pages/Impact';
import Login from '../features/auth/pages/Login';
import Register from '../features/auth/pages/Register';

import DonorDashboard from '../features/donor/pages/Dashboard';
import CreateDonation from '../features/donor/pages/CreateDonation';
import DonorDonations from '../features/donor/pages/Donations';
import DonationDetails from '../features/donor/pages/DonationDetails';

import NgoDashboard from '../features/ngo/pages/Dashboard';
import NgoDonations from '../features/ngo/pages/Donations';
import NgoInventory from '../features/ngo/pages/Inventory';
import NgoOrganisations from '../features/ngo/pages/Organisations';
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

        {/* Donor Portal */}
        <Route path="/donor" element={<DonorDashboard />} />
        <Route path="/donor/donations/new" element={<CreateDonation />} />
        <Route path="/donor/donations" element={<DonorDonations />} />
        <Route path="/donor/donations/:id" element={<DonationDetails />} />

        {/* NGO Control Hub */}
        <Route path="/ngo" element={<NgoDashboard />} />
        <Route path="/ngo/donations" element={<NgoDonations />} />
        <Route path="/ngo/inventory" element={<NgoInventory />} />
        <Route path="/ngo/organisations" element={<NgoOrganisations />} />
        <Route path="/ngo/allocations" element={<NgoAllocations />} />
        <Route path="/ngo/logistics" element={<NgoLogistics />} />
        <Route path="/ngo/marketplace" element={<NgoMarketplace />} />

        {/* Registered Organisation Hub */}
        <Route path="/organisation" element={<OrgDashboard />} />
        <Route path="/organisation/requests" element={<OrgRequests />} />

        {/* Volunteer Portal */}
        <Route path="/volunteer" element={<VolunteerDashboard />} />
        <Route path="/volunteer/tasks" element={<VolunteerTasks />} />

        {/* Platform Admin */}
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </AppLayout>
  );
}
