"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import * as XLSX from "xlsx";
import { supabase } from "../lib/supabase/client";

export default function DataEntryPage() {
  // --- State Management ---
  const [user, setUser] = useState(null);
  const [entries, setEntries] = useState([]);
  const [editId, setEditId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm();

  // --- Data Fetching ---
  const refreshEntries = useCallback(async () => {
    const { data, error } = await supabase.from("entries").select("*").order("date", { ascending: false });
    if (error) {
      console.error("Error loading entries:", error);
      alert(`Error loading entries: ${error.message}`);
    } else {
      setEntries(data || []);
    }
  }, []);

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsLoading(true);

      // 1. Get the current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      // 2. Fetch profile and entries in parallel for efficiency
      const [profileResponse, entriesResponse] = await Promise.all([
        supabase.from("profiles").select("role, name").eq("id", user.id).single(),
        supabase.from("entries").select("*").order("date", { ascending: false })
      ]);

      // 3. Set user with profile data
      const { data: profile } = profileResponse;
      setUser({
        id: user.id,
        name: profile?.name || user.email,
        role: profile?.role || "user",
      });

      // 4. Set entries
      if (entriesResponse.error) {
        console.error("Error loading entries:", entriesResponse.error);
        setEntries([]);
      } else {
        setEntries(entriesResponse.data || []);
      }

      setIsLoading(false);
    };

    fetchInitialData();
  }, []);

  // --- CRUD Operations ---
  const onSubmit = async (data) => {
    if (!user) return alert("You must be logged in to submit data.");

    const payload = {
      date: data.date,
      project: data.project,
      task: data.task,
      hours: Number(data.hours),
      submittedby: user.id,
      // No start_date or end_date
    };

    // Add submittedat timestamp only for new entries
    if (!editId) {
      payload.submittedat = new Date().toISOString();
    }

    try {
      const query = editId
        ? supabase.from("entries").update(payload).eq("id", editId)
        : supabase.from("entries").insert([payload]);

      await query;

      reset();
      setEditId(null);
      await refreshEntries(); // Re-fetch the latest entries
    } catch (error) {
      console.error("Error submitting data:", error);
      alert(`Error: ${error.message}`);
    }
  };

  const handleEdit = (entry) => {
    if (entry.submittedby !== user?.id && user?.role !== "admin") {
      return alert("You can only edit your own entries.");
    }
    setEditId(entry.id);
    setValue("date", entry.date);
    setValue("project", entry.project);
    setValue("task", entry.task);
    setValue("hours", entry.hours);
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure?")) return;
    try {
      await supabase.from("entries").delete().eq("id", id);
      await refreshEntries(); // Re-fetch the latest entries
    } catch (error) {
      console.error("Error deleting entry:", error);
      alert(`Error: ${error.message}`);
    }
  };

  // --- Event Handlers ---
  const downloadExcel = () => {
    const ws = XLSX.utils.json_to_sheet(entries);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Entries");
    XLSX.writeFile(wb, "data_entries.xlsx");
  };

  // --- Render Logic ---
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gray-800 bg-opacity-70 backdrop-blur-md rounded-2xl shadow-2xl p-6 mb-8">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white">Daily Work Report</h1>
              <p className="text-gray-300 mt-2">
                {user ? `Welcome, ${user.name}` : "Please log in to submit data"}
              </p>
            </div>
            <button
              onClick={downloadExcel}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center font-medium"
            >
              <span className="mr-2">📊</span>
              Export Data
            </button>

          </div>

          {/* Form Section */}
          <div className="bg-gray-700 bg-opacity-50 p-6 rounded-xl border border-gray-600 mb-8">
            <h2 className="text-xl font-semibold text-white mb-4">
              {editId ? "Edit Entry" : "Create New Entry"}
            </h2>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                {/* Form Fields */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Date</label>
                  <input type="date" {...register("date", { required: "Date is required" })} className="w-full p-3 bg-gray-600 text-white rounded-lg" />
                  {errors.date && <p className="mt-1 text-sm text-red-400">{errors.date.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Project</label>
                  <select {...register("project", { required: "Project is required" })} className="w-full p-3 bg-gray-600 text-white rounded-lg">
                    <option value="">Select Project</option>
                    <option value="Project A">Project A</option>
                  </select>
                  {errors.project && <p className="mt-1 text-sm text-red-400">{errors.project.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Task</label>
                  <input type="text" {...register("task", { required: "Task is required" })} className="w-full p-3 bg-gray-600 text-white rounded-lg" />
                  {errors.task && <p className="mt-1 text-sm text-red-400">{errors.task.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Hours</label>
                  <input type="number" step="0.25" {...register("hours", { required: "Hours is required" })} className="w-full p-3 bg-gray-600 text-white rounded-lg" />
                  {errors.hours && <p className="mt-1 text-sm text-red-400">{errors.hours.message}</p>}
                </div>
              </div>
              <div className="flex gap-3">
                <button type="submit" className="bg-amber-500 hover:bg-amber-600 text-gray-900 px-6 py-3 rounded-lg font-medium">
                  {editId ? "Update Entry" : "Submit Entry"}
                </button>
                {editId && (
                  <button type="button" onClick={() => { setEditId(null); reset(); }} className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg">
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Entries Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-600">
              <thead className="bg-amber-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Project</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Task</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Hours</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-900 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-gray-700 divide-y divide-gray-600">
                {entries.length > 0 ? entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-6 py-4 text-white">{new Date(entry.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-white">{entry.project}</td>
                    <td className="px-6 py-4 text-white">{entry.task}</td>
                    <td className="px-6 py-4 text-white">{entry.hours}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
  <button
    onClick={() => handleEdit(entry)}
    disabled={entry.submittedby !== user?.id && user?.role !== "admin"}
    className={`mr-3 transition-colors ${
      entry.submittedby !== user?.id && user?.role !== "admin"
        ? "text-gray-500 cursor-not-allowed"
        : "text-amber-400 hover:text-amber-300"
    }`}
  >
    Edit
  </button>
  <button
    onClick={() => handleDelete(entry.id)}
    disabled={entry.submittedby !== user?.id && user?.role !== "admin"}
    className={`transition-colors ${
      entry.submittedby !== user?.id && user?.role !== "admin"
        ? "text-gray-500 cursor-not-allowed"
        : "text-red-400 hover:text-red-300"
    }`}
  >
    Delete
  </button>
</td>

                  </tr>
                )) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center text-gray-400">No entries found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
