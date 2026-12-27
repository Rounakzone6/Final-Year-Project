import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import axios from "axios";
import AppContext from "./AppContext";

const ContextProvider = (props) => {
  const backendUrl = import.meta.env.VITE_BACKEND_URL;
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState(localStorage.getItem("role") || "");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [stateList, setStateList] = useState([]);
  const [cityList, setCityList] = useState([]);
  const [collegeList, setCollegeList] = useState([]);
  const [hostelList, setHostelList] = useState([]);
  const [pgList, setPgList] = useState([]);
  const [messList, setMessList] = useState([]);
  const [adminList, setAdminList] = useState([]);
  const [ownerList, setOwnerList] = useState([]);
  const navigate = useNavigate();

  const clearSession = useCallback(() => {
    setToken("");
    setRole("");
    setStateList([]);
    setCityList([]);
    setCollegeList([]);
    setHostelList([]);
    setPgList([]);
    setMessList([]);
    setAdminList([]);
    setOwnerList([]);
    localStorage.removeItem("token");
    localStorage.removeItem("role");
  }, []);

  useEffect(() => {
    if (token && role) {
      localStorage.setItem("token", token);
      localStorage.setItem("role", role);
    } else if (!token) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
    }
  }, [token, role]);

  const refreshData = useCallback(async () => {
    if (!token || !backendUrl) return;
    setLoading(true);
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const results = await Promise.allSettled([
        axios.get(`${backendUrl}/state`),
        axios.get(`${backendUrl}/city`),
        axios.get(`${backendUrl}/admin/college`, { headers }),
        axios.get(`${backendUrl}/admin/hostel`, { headers }),
        axios.get(`${backendUrl}/admin/pg`, { headers }),
        axios.get(`${backendUrl}/admin/mess`, { headers }),
        axios.get(`${backendUrl}/owner`, { headers }),
      ]);

      const unauthorized = results.some(
        (res) =>
          res.status === "rejected" && res.reason?.response?.status === 401
      );
      if (unauthorized) {
        toast.error("Session expired. Please log in again.");
        clearSession();
        navigate("/");
        return;
      }

      const [stateRes, cityRes, collegeRes, hostelRes, pgRes, messRes, ownerRes] =
        results;

      if (stateRes.status === "fulfilled" && stateRes.value.data.success) {
        setStateList(stateRes.value.data.states);
      }
      if (cityRes.status === "fulfilled" && cityRes.value.data.success) {
        setCityList(cityRes.value.data.cities);
      }
      if (collegeRes.status === "fulfilled" && collegeRes.value.data.success) {
        setCollegeList(collegeRes.value.data.colleges);
      }
      if (hostelRes.status === "fulfilled" && hostelRes.value.data.success) {
        setHostelList(hostelRes.value.data.hostels);
      }
      if (pgRes.status === "fulfilled" && pgRes.value.data.success) {
        setPgList(pgRes.value.data.pgs);
      }
      if (messRes.status === "fulfilled" && messRes.value.data.success) {
        setMessList(messRes.value.data.mess);
      }
      if (ownerRes.status === "fulfilled" && ownerRes.value.data.success) {
        setOwnerList(ownerRes.value.data.owners);
      }

      const failed = results.filter((res) => res.status === "rejected");
      if (failed.length > 0) {
        toast.error("Some dashboard records failed to load");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, token, clearSession, navigate]);

  const refreshAdmins = useCallback(async () => {
    if (!token || !backendUrl || role !== "superadmin") {
      setAdminList([]);
      return;
    }
    try {
      const res = await axios.get(`${backendUrl}/admin/list`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setAdminList(res.data.adminList);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        toast.error("Session expired. Please log in again.");
        clearSession();
        navigate("/");
        return;
      }
      toast.error(error.response?.data?.message || "Error loading admin list");
    }
  }, [token, role, backendUrl, clearSession, navigate]);

  useEffect(() => {
    if (token && backendUrl) {
      refreshData();
      refreshAdmins();
    }
  }, [token, role, backendUrl, refreshData, refreshAdmins]);

  const value = useMemo(
    () => ({
      token,
      role,
      backendUrl,
      loading,
      cityList,
      collegeList,
      adminList,
      ownerList,
      stateList,
      hostelList,
      pgList,
      messList,
      setMessList,
      setPgList,
      setStateList,
      setHostelList,
      setOwnerList,
      setAdminList,
      navigate,
      setCityList,
      setCollegeList,
      setLoading,
      setToken,
      setRole,
      clearSession,
      refreshData,
      refreshAdmins,
    }),
    [
      token,
      role,
      stateList,
      hostelList,
      ownerList,
      backendUrl,
      adminList,
      pgList,
      messList,
      loading,
      cityList,
      collegeList,
      navigate,
      clearSession,
      refreshData,
      refreshAdmins,
    ]
  );

  return (
    <AppContext.Provider value={value}>{props.children}</AppContext.Provider>
  );
};

export default ContextProvider;
