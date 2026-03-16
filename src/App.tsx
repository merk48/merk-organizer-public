import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "@/context/AppContext";
import { UserProfileProvider } from "@/context/UserProfileContext";
import { ForestTimerProvider } from "@/context/ForestTimerContext";
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/clerk-react";
import AppLayout from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import BoardPage from "@/pages/BoardPage";
import SprintsPage from "@/pages/SprintsPage";
import SprintDetailPage from "@/pages/SprintDetailPage";
import TodayPage from "@/pages/TodayPage";
import CoursesPage from "@/pages/CoursesPage";
import CourseDetailPage from "@/pages/CourseDetailPage";
import ProjectsPage from "@/pages/ProjectsPage";
import ProjectDetailPage from "@/pages/ProjectDetailPage";
import OtherPage from "@/pages/OtherPage";
import OtherDetailPage from "@/pages/OtherDetailPage";
import SettingsPage from "@/pages/SettingsPage";
import MyDataPage from "@/pages/MyDataPage";
import NotesPage from "@/pages/NotesPage";
import PlannerPage from "@/pages/PlannerPage";
import PlanDetailPage from "@/pages/PlanDetailPage";
import ProjectTemplatesPage from "@/pages/ProjectTemplatesPage";
import ProjectTemplateDetailPage from "@/pages/ProjectTemplateDetailPage";
import ForestPage from "@/pages/ForestPage";
import ForestOverviewPage from "@/pages/ForestOverviewPage";
import TutorPage from "@/pages/TutorPage";
import TutorRepoPage from "@/pages/TutorRepoPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <SignedIn>
          <UserProfileProvider>
            <AppProvider>
              <ForestTimerProvider>
              <AppLayout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/board" element={<BoardPage />} />
                  <Route path="/sprints" element={<SprintsPage />} />
                  <Route path="/sprints/:id" element={<SprintDetailPage />} />
                  <Route path="/today" element={<TodayPage />} />
                  <Route path="/courses" element={<CoursesPage />} />
                  <Route path="/courses/:id" element={<CourseDetailPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:id" element={<ProjectDetailPage />} />
                  <Route path="/other" element={<OtherPage />} />
                  <Route path="/other/:id" element={<OtherDetailPage />} />
                  <Route path="/notes" element={<NotesPage />} />
                  <Route path="/planner" element={<PlannerPage />} />
                  <Route path="/planner/:id" element={<PlanDetailPage />} />
                  <Route path="/templates" element={<ProjectTemplatesPage />} />
                  <Route path="/templates/:id" element={<ProjectTemplateDetailPage />} />
                  <Route path="/forest" element={<ForestPage />} />
                  <Route path="/forest/overview" element={<ForestOverviewPage />} />
                  <Route path="/tutor" element={<TutorPage />} />
                  <Route path="/tutor/:id" element={<TutorRepoPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/my-data" element={<MyDataPage />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </AppLayout>
              </ForestTimerProvider>
            </AppProvider>
          </UserProfileProvider>
        </SignedIn>
        <SignedOut>
          <RedirectToSignIn />
        </SignedOut>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
