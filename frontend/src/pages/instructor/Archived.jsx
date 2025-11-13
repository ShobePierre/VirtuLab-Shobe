import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "../../web_components/Header";
import Sidebar from "./Sidebar";

function Archived_Instructor() {
  const [archived, setArchived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchArchivedSubjects = async () => {
      try {
        const response = await axios.get(
          "http://localhost:5000/instructor/archived",
          { headers: { Authorization: `Bearer ${token}` } }
        );
    
        setArchived(response.data?.archived || []);
      } catch (err) {
        console.error("❌ Error fetching archived subjects:", err);
        if (err.response?.status === 401) {
          alert("Session expired. Please log in again.");
          localStorage.removeItem("token");
          navigate("/login");
        } else {
          alert(err.response?.data?.message || "Failed to load archived subjects.");
        }
      } finally {
        setLoading(false);
      }
    };
    

    fetchArchivedSubjects();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const handleRestore = async (subjectId) => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Session expired. Please log in again.");
      navigate("/login");
      return;
    }

    try {
      await axios.put(
        `http://localhost:5000/instructor/restore/${subjectId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // ✅ Remove restored subject from local list instantly
      setArchived((prev) => prev.filter((s) => s.subject_id !== subjectId));

      alert("✅ Subject restored successfully!");
    } catch (err) {
      console.error("Error restoring subject:", err);
      alert(err.response?.data?.message || "Failed to restore subject.");
    }
  };

  return (
    <div className="flex bg-[#E5E5E5] min-h-screen">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col">
        <Header
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onLogout={handleLogout}
        />

        <main className="flex-grow p-8 transition-all duration-300">
          <h1 className="text-2xl font-semibold text-gray-800 mb-6 text-center">
            Archived Classes
          </h1>

          {loading ? (
            <p className="text-center text-gray-600">Loading...</p>
          ) : archived.length === 0 ? (
            <p className="text-center text-gray-600">No archived classes.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {archived.map((subj) => (
                <div
                  key={subj.subject_id}
                  className="bg-white rounded-xl shadow p-5 border border-gray-200 flex flex-col"
                >
                  <div className="mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {subj.title || "Untitled Class"}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {subj.description || "No description available."}
                    </p>
                    {subj.class_code && (
                      <p className="text-xs text-gray-500 mt-2">
                        Code: {subj.class_code}
                      </p>
                    )}
                  </div>

                  <div className="mt-auto flex gap-3">
                    <button
                      onClick={() => handleRestore(subj.subject_id)}
                      className="px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                    >
                      Restore
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default Archived_Instructor;
