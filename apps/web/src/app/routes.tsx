// Central route table, grouped by feature/role per SRS user classes.
// TODO: wrap role-specific routes in a ProtectedRoute once useAuth.ts exposes role.
import { Routes, Route } from 'react-router-dom';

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
import OrgAllocations from '../features/organisations/pages/Allocations';
import OrgHistory from '../features/organisations/pages/History';

import VolunteerDashboard from '../features/volunteer/pages/Dashboard';
import VolunteerTasks from '../features/volunteer/pages/Tasks';
import VolunteerTaskDetails from '../features/volunteer/pages/TaskDetails';
import VolunteerHistory from '../features/volunteer/pages/History';

import Browse from '../features/marketplace/pages/Browse';
import ListingDetails from '../features/marketplace/pages/ListingDetails';
import Orders from '../features/marketplace/pages/Orders';
import OrderDetails from '../features/marketplace/pages/OrderDetails';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Browse />} />
      <Route path="/listings/:id" element={<ListingDetails />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Donor */}
      <Route path="/donor" element={<DonorDashboard />} />
      <Route path="/donor/donations/new" element={<CreateDonation />} />
      <Route path="/donor/donations" element={<DonorDonations />} />
      <Route path="/donor/donations/:id" element={<DonationDetails />} />

      {/* NGO */}
      <Route path="/ngo" element={<NgoDashboard />} />
      <Route path="/ngo/donations" element={<NgoDonations />} />
      <Route path="/ngo/inventory" element={<NgoInventory />} />
      <Route path="/ngo/organisations" element={<NgoOrganisations />} />
      <Route path="/ngo/allocations" element={<NgoAllocations />} />
      <Route path="/ngo/logistics" element={<NgoLogistics />} />
      <Route path="/ngo/marketplace" element={<NgoMarketplace />} />

      {/* Registered organisation */}
      <Route path="/organisation" element={<OrgDashboard />} />
      <Route path="/organisation/requests" element={<OrgRequests />} />
      <Route path="/organisation/allocations" element={<OrgAllocations />} />
      <Route path="/organisation/history" element={<OrgHistory />} />

      {/* Volunteer */}
      <Route path="/volunteer" element={<VolunteerDashboard />} />
      <Route path="/volunteer/tasks" element={<VolunteerTasks />} />
      <Route path="/volunteer/tasks/:id" element={<VolunteerTaskDetails />} />
      <Route path="/volunteer/history" element={<VolunteerHistory />} />

      {/* Public marketplace */}
      <Route path="/orders" element={<Orders />} />
      <Route path="/orders/:id" element={<OrderDetails />} />

      {/* TODO: /admin routes once features/admin/pages has components */}
    </Routes>
  );
}
