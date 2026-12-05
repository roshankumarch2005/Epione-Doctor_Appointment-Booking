import axios from "axios";
import { createContext, useCallback, useState } from "react";
import { toast } from "react-toastify";

export const AdminContext = createContext();

const AdminContextProvider = (props) => {
  const [aToken, setAToken] = useState(
    localStorage.getItem("aToken") ? localStorage.getItem("aToken") : ""
  );
  const backendUrl = import.meta.env.VITE_BACKEND_URL;
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [dashData, setDashData] = useState(false);

  const getAllDoctors = useCallback(async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/admin/all-doctors", {
        headers: { aToken },
      });
      if (data.success) {
        setDoctors(data.doctors);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  }, [backendUrl, aToken]);

  const changeAvailability = useCallback(
    async (docId) => {
      try {
        const { data } = await axios.post(
          backendUrl + "/api/admin/change-availability",
          { docId },
          { headers: { aToken } }
        );
        if (data.success) {
          toast.success(data.message);
          getAllDoctors();
        } else {
          toast.error(data.message);
        }
      } catch (error) {
        console.log(error);
        toast.error(error.message);
      }
    },
    [backendUrl, aToken, getAllDoctors]
  );

  const getAllAppointments = useCallback(async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/admin/appointments", {
        headers: { aToken },
      });
      if (data.success) {
        setAppointments([...(data.appointments || [])].reverse());
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
      console.log(error);
    }
  }, [backendUrl, aToken]);

  const cancelAppointment = useCallback(
    async (appointmentId) => {
      try {
        const { data } = await axios.post(
          backendUrl + "/api/admin/cancel-appointment",
          { appointmentId },
          { headers: { aToken } }
        );

        if (data.success) {
          toast.success(data.message);
          getAllAppointments();
        } else {
          toast.error(data.message);
        }
      } catch (error) {
        toast.error(error.message);
        console.log(error);
      }
    },
    [backendUrl, aToken, getAllAppointments]
  );

  const getDashData = useCallback(async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/admin/dashboard", {
        headers: { aToken },
      });

      if (data.success) {
        setDashData(data.dashData);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.message);
    }
  }, [backendUrl, aToken]);

  const resetDoctorPassword = useCallback(
    async (docId, password) => {
      try {
        const { data } = await axios.post(
          backendUrl + "/api/admin/reset-doctor-password",
          { docId, password },
          { headers: { aToken } }
        );
        if (data.success) {
          toast.success(data.message);
          return true;
        }
        toast.error(data.message);
        return false;
      } catch (error) {
        toast.error(error.message);
        return false;
      }
    },
    [backendUrl, aToken]
  );

  const value = {
    aToken,
    setAToken,
    backendUrl,
    doctors,
    getAllDoctors,
    changeAvailability,
    resetDoctorPassword,
    appointments,
    setAppointments,
    getAllAppointments,
    cancelAppointment,
    getDashData,
    dashData,
  };

  return (
    <AdminContext.Provider value={value}>
      {props.children}
    </AdminContext.Provider>
  );
};

export default AdminContextProvider;
