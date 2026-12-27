import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import axios from "axios";
import AppContext from "./AppContext";

const ContextProvider = (props) => {
  const [loading, setLoading] = useState(false);
  const [stateList, setStateList] = useState([]);
  const [cityList, setCityList] = useState([]);
  const [collegeList, setCollegeList] = useState([]);
  const [hostelList, setHostelList] = useState([]);
  const [pgList, setPgList] = useState([]);
  const [messList, setMessList] = useState([]);

  const backendUrl = import.meta.env.VITE_BACKEND_URL;
  const mapId = import.meta.env.VITE_GOOGLE_MAPID;
  const googleApiKey = import.meta.env.VITE_GOOGLE_MAP_API_KEY;

  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const results = await Promise.allSettled([
          axios.get(`${backendUrl}/state`),
          axios.get(`${backendUrl}/city`),
          axios.get(`${backendUrl}/college`),
          axios.get(`${backendUrl}/hostel`),
          axios.get(`${backendUrl}/pg`),
          axios.get(`${backendUrl}/mess`),
        ]);

        const [stateRes, cityRes, collegeRes, hostelRes, pgRes, messRes] =
          results;

        if (stateRes.status === "fulfilled" && stateRes.value.data.success) {
          setStateList(stateRes.value.data.states);
        }
        if (cityRes.status === "fulfilled" && cityRes.value.data.success) {
          setCityList(cityRes.value.data.cities);
        }
        if (
          collegeRes.status === "fulfilled" &&
          collegeRes.value.data.success
        ) {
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

        if (results.some((item) => item.status === "rejected")) {
          toast.error("Some listings could not be loaded right now.");
        }
      } catch (error) {
        toast.error(error.message);
      } finally {
        setLoading(false);
      }
    };

    if (backendUrl) loadData();
  }, [backendUrl]);

  const value = useMemo(
    () => ({
      backendUrl,
      loading,
      mapId,
      googleApiKey,
      stateList,
      cityList,
      collegeList,
      hostelList,
      pgList,
      messList,
      navigate,
      setStateList,
      setCityList,
      setCollegeList,
      setHostelList,
      setPgList,
      setMessList,
    }),
    [
      navigate,
      backendUrl,
      loading,
      mapId,
      googleApiKey,
      stateList,
      cityList,
      collegeList,
      hostelList,
      pgList,
      messList,
    ]
  );

  return (
    <AppContext.Provider value={value}>{props.children}</AppContext.Provider>
  );
};

export default ContextProvider;
