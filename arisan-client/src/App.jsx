import { BrowserRouter, Route, Routes } from "react-router";
import BaseLayout from "./views/BaseLayout";
import Home from "./views/Home";
import Login from "./views/Login";
import Register from "./views/Register";
import JoinGroup from "./views/JoinGroup";
import Dashboard from "./views/Dashboard";
import AddGroup from "./views/AddGroup";
import EditGroup from "./views/EditGroup";
import DetailGroup from "./views/DetailGroup";
import DetailRound from "./views/DetailRound";
import NotFound from "./views/NotFound";

export default function App() {
    return (
        <>
            <BrowserRouter>
                <Routes>
                    {/* Bisa dibuka tanpa login */}
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/join/:inviteCode" element={<JoinGroup />} />

                    {/* Harus login */}
                    <Route element={<BaseLayout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/groups/add" element={<AddGroup />} />
                        <Route path="/groups/:id" element={<DetailGroup />} />
                        <Route path="/groups/:id/edit" element={<EditGroup />} />
                        <Route path="/rounds/:id" element={<DetailRound />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                </Routes>
            </BrowserRouter>
        </>
    );
}
