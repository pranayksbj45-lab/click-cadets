
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../../lib/supabase";

const TEAM_NAME_OPTIONS = [
  "Cherryyyhhh",
  "Deepakk",
  "Dheeraj",
  "Dolly",
  "Esha",
  "Harshith Ram Reddy",
  "HEMANTH KUMAR",
  "KATA.PRASANNA K...",
  "lucky",
  "Ashwith Reddy",
  "Viskus Patel",
  "sriharish",
  "Alankritha",
  "Amrutha",
  "Avijith",
  "Chakrihhh",
  "Rohith",
  "Sai",
  "Shamita",
  "Srujann",
  "Sunny",
  "Tamanna",
  "Venni Battula",
  "Vipul Sai",
  "MANI",
  "Micro Artist Nithin",
  "Mokshith",
  "Mokshitha",
  "Poojitha",
  "Pranavi Varma Alluri",
  "Prathik",
  "Pranay",
  "Priya",
  "Rishikesh",
  "Rohii",
];

export default function AdminPage() {
  const ADMIN_EMAIL = "pranayksbj45@gmail.com";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(false);

  const [bookings, setBookings] = useState<any[]>([]);
  const [team, setTeam] = useState<any[]>([]);
  const [galleryPhotos, setGalleryPhotos] = useState<any[]>([]);
  const [galleryEvents, setGalleryEvents] = useState<any[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);

  const [deletingPhoto, setDeletingPhoto] = useState<string | null>(null);
  const [selectedEventToDelete, setSelectedEventToDelete] = useState("");
  const [deletingEvent, setDeletingEvent] = useState(false);

  const [memberName, setMemberName] = useState("");
  const [memberRole, setMemberRole] = useState("Photographer");
  const [addingMember, setAddingMember] = useState(false);

  const [eventName, setEventName] = useState("");
  const [selectedPhotos, setSelectedPhotos] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);

  // AVAILABLE NAMES
  const availableTeamNames = TEAM_NAME_OPTIONS.filter(
    (name) =>
      !team.some(
        (member) =>
          member.name.trim().toLowerCase() === name.trim().toLowerCase()
      )
  );

  // BOOKINGS
  async function getBookings() {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      alert("Bookings error: " + error.message);
      return;
    }

    setBookings(data || []);
  }

  // TEAM
  async function getTeam() {
    const { data, error } = await supabase
      .from("team_members")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      alert("Team error: " + error.message);
      return;
    }

    setTeam(data || []);
  }

  // ADD TEAM MEMBER
  async function addTeamMember(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!memberName) {
      alert("Please select a team member.");
      return;
    }

    const alreadyExists = team.some(
      (member) =>
        member.name.trim().toLowerCase() === memberName.trim().toLowerCase()
    );

    if (alreadyExists) {
      alert("This team member has already been added.");
      return;
    }

    setAddingMember(true);

    try {
      const { error } = await supabase.from("team_members").insert({
        name: memberName,
        role: memberRole,
        active: true,
      });

      if (error) {
        throw new Error(error.message);
      }

      alert(memberName + " added successfully!");

      setMemberName("");
      setMemberRole("Photographer");

      await getTeam();
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Could not add team member."
      );
    } finally {
      setAddingMember(false);
    }
  }

  // LOAD EVENTS AND PHOTOS
  async function getGalleryPhotos() {
    setLoadingGallery(true);

    try {
      const { data: events, error: eventsError } = await supabase
        .from("gallery_events")
        .select("id, name, folder_name")
        .order("created_at", { ascending: false });

      if (eventsError) {
        throw new Error("Event loading failed: " + eventsError.message);
      }

      setGalleryEvents(events || []);

      const { data: items, error: storageError } = await supabase.storage
        .from("gallery")
        .list("photos", { limit: 1000 });

      if (storageError) {
        throw new Error("Gallery loading failed: " + storageError.message);
      }

      const allPhotos: any[] = [];

      const folders = (items || []).filter(
        (item) => !item.id && !item.metadata && item.name
      );

      const rootFiles = (items || []).filter(
        (item) => (item.id || item.metadata) && item.name
      );

      for (const photo of rootFiles) {
        if (
          photo.metadata?.mimetype &&
          !photo.metadata.mimetype.startsWith("image/")
        ) {
          continue;
        }

        const path = `photos/${photo.name}`;

        const { data } = supabase.storage
          .from("gallery")
          .getPublicUrl(path);

        allPhotos.push({
          name: photo.name,
          path,
          event: "Other Photos",
          url: data.publicUrl,
        });
      }

      for (const folder of folders) {
        const folderPath = `photos/${folder.name}`;

        const { data: files, error } = await supabase.storage
          .from("gallery")
          .list(folderPath, { limit: 1000 });

        if (error) {
          console.error(error.message);
          continue;
        }

        const matchingEvent = (events || []).find(
          (event) => event.folder_name === folder.name
        );

        const eventLabel =
          matchingEvent?.name || folder.name.replace(/[-_]+/g, " ");

        for (const photo of files || []) {
          if (!photo.name || (!photo.id && !photo.metadata)) {
            continue;
          }

          if (
            photo.metadata?.mimetype &&
            !photo.metadata.mimetype.startsWith("image/")
          ) {
            continue;
          }

          const path = `${folderPath}/${photo.name}`;

          const { data } = supabase.storage
            .from("gallery")
            .getPublicUrl(path);

          allPhotos.push({
            name: photo.name,
            path,
            event: eventLabel,
            url: data.publicUrl,
          });
        }
      }

      setGalleryPhotos(allPhotos);
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Gallery loading failed."
      );
    } finally {
      setLoadingGallery(false);
    }
  }

  // UPLOAD EVENT
  async function uploadEvent() {
    const trimmedEventName = eventName.trim();

    if (!trimmedEventName) {
      alert("Please enter an event name.");
      return;
    }

    if (!selectedPhotos || selectedPhotos.length === 0) {
      alert("Please select a folder containing photos.");
      return;
    }

    setUploading(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || userData.user?.email !== ADMIN_EMAIL) {
        throw new Error("Only the authorised admin can upload photos.");
      }

      const folderName = trimmedEventName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      if (!folderName) {
        throw new Error("Please enter a valid event name.");
      }

      const { data: existingEvent, error: searchError } = await supabase
        .from("gallery_events")
        .select("id, name, folder_name")
        .eq("name", trimmedEventName)
        .maybeSingle();

      if (searchError) {
        throw new Error("Event lookup failed: " + searchError.message);
      }

      let eventFolder = existingEvent?.folder_name;

      if (!existingEvent) {
        const { data: newEvent, error: createError } = await supabase
          .from("gallery_events")
          .insert({
            name: trimmedEventName,
            folder_name: folderName,
          })
          .select("id, name, folder_name")
          .single();

        if (createError) {
          throw new Error("Event creation failed: " + createError.message);
        }

        eventFolder = newEvent.folder_name;
      }

      if (!eventFolder) {
        throw new Error("Event folder could not be found.");
      }

      await getGalleryPhotos();

      let uploadedCount = 0;
      let skippedCount = 0;
      let failedCount = 0;

      for (let i = 0; i < selectedPhotos.length; i++) {
        const photo = selectedPhotos[i];

        if (
          !photo.type.startsWith("image/") ||
          photo.size > 10 * 1024 * 1024
        ) {
          skippedCount++;
          continue;
        }

        const safeFileName = photo.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "-"
        );

        const filePath = `photos/${eventFolder}/${Date.now()}-${i}-${safeFileName}`;

        const { error: uploadError } = await supabase.storage
          .from("gallery")
          .upload(filePath, photo);

        if (uploadError) {
          console.error(uploadError.message);
          failedCount++;
        } else {
          uploadedCount++;
        }
      }

      await getGalleryPhotos();

      alert(
        `Upload completed!\n\nEvent: ${trimmedEventName}\nUploaded: ${uploadedCount}\nSkipped: ${skippedCount}\nFailed: ${failedCount}`
      );

      if (uploadedCount > 0) {
        setEventName("");
        setSelectedPhotos(null);

        const input = document.getElementById(
          "event-folder-upload"
        ) as HTMLInputElement | null;

        if (input) input.value = "";
      }
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Event upload failed."
      );
    } finally {
      setUploading(false);
    }
  }

  // DELETE ONE PHOTO
  async function deletePhoto(photo: any) {
    const confirmed = window.confirm(
      `Delete this photo?\n\n${photo.event}\n${photo.name}`
    );

    if (!confirmed) return;

    setDeletingPhoto(photo.path);

    try {
      const { data: userData } = await supabase.auth.getUser();

      if (userData.user?.email !== ADMIN_EMAIL) {
        throw new Error("Only admin can delete photos.");
      }

      const { error } = await supabase.storage
        .from("gallery")
        .remove([photo.path]);

      if (error) throw new Error(error.message);

      alert("Photo deleted successfully!");

      await getGalleryPhotos();
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Photo deletion failed."
      );
    } finally {
      setDeletingPhoto(null);
    }
  }

  // DELETE ENTIRE EVENT
  async function deleteEntireEvent() {
    const selectedEvent = galleryEvents.find(
      (event) => event.folder_name === selectedEventToDelete
    );

    if (!selectedEvent) {
      alert("Please select an event.");
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete this event and all its photos?\n\n${selectedEvent.name}`
    );

    if (!confirmed) return;

    setDeletingEvent(true);

    try {
      const { data: userData } = await supabase.auth.getUser();

      if (userData.user?.email !== ADMIN_EMAIL) {
        throw new Error("Only admin can delete events.");
      }

      const folderPath = `photos/${selectedEvent.folder_name}`;
      const filePaths: string[] = [];

      let offset = 0;
      const pageSize = 1000;

      while (true) {
        const { data: files, error } = await supabase.storage
          .from("gallery")
          .list(folderPath, {
            limit: pageSize,
            offset,
          });

        if (error) {
          throw new Error("Could not read event folder: " + error.message);
        }

        const currentFiles = (files || []).filter(
          (file) => file.name && (file.id || file.metadata)
        );

        filePaths.push(
          ...currentFiles.map((file) => `${folderPath}/${file.name}`)
        );

        if (!files || files.length < pageSize) break;

        offset += pageSize;
      }

      for (let i = 0; i < filePaths.length; i += 100) {
        const { error } = await supabase.storage
          .from("gallery")
          .remove(filePaths.slice(i, i + 100));

        if (error) {
          throw new Error("Photo deletion failed: " + error.message);
        }
      }

      const { error: eventError } = await supabase
        .from("gallery_events")
        .delete()
        .eq("id", selectedEvent.id);

      if (eventError) {
        throw new Error(
          "Event record deletion failed: " + eventError.message
        );
      }

      alert("Event deleted successfully!");

      setSelectedEventToDelete("");

      await getGalleryPhotos();
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Event deletion failed."
      );
    } finally {
      setDeletingEvent(false);
    }
  }

  // UPDATE BOOKING STATUS
  async function updateBookingStatus(id: string, status: string) {
    const { error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id);

    if (error) {
      alert("Status update failed: " + error.message);
      return;
    }

    await getBookings();
  }

  // LOGIN
  async function login() {
    if (!email || !password) {
      alert("Enter email and password.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert("Login failed: " + error.message);
      setLoading(false);
      return;
    }

    if (data.user?.email !== ADMIN_EMAIL) {
      await supabase.auth.signOut();
      alert("This account is not authorised.");
      setLoading(false);
      return;
    }

    setLoggedIn(true);

    await Promise.all([
      getBookings(),
      getTeam(),
      getGalleryPhotos(),
    ]);

    setLoading(false);
  }

  // LOGOUT
  async function logout() {
    await supabase.auth.signOut();

    setLoggedIn(false);
    setBookings([]);
    setTeam([]);
    setGalleryPhotos([]);
    setGalleryEvents([]);
    setSelectedEventToDelete("");
    setPassword("");
  }

  // RESTORE ADMIN SESSION
  useEffect(() => {
    async function checkSession() {
      const { data } = await supabase.auth.getSession();

      if (data.session?.user.email === ADMIN_EMAIL) {
        setLoggedIn(true);

        await Promise.all([
          getBookings(),
          getTeam(),
          getGalleryPhotos(),
        ]);
      }
    }

    checkSession();
  }, []);

  if (!loggedIn) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-5">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
          <h1 className="text-3xl font-black text-center mb-2">
            Admin Login
          </h1>

          <p className="text-slate-500 text-center mb-8">
            Click Cadets Dashboard
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              login();
            }}
            className="space-y-4"
          >
            <input
              type="email"
              placeholder="Admin Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-xl p-3"
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border rounded-xl p-3"
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white p-3 rounded-xl font-bold disabled:opacity-50"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const groupedPhotos = galleryPhotos.reduce(
    (groups: Record<string, any[]>, photo) => {
      if (!groups[photo.event]) {
        groups[photo.event] = [];
      }

      groups[photo.event].push(photo);
      return groups;
    },
    {}
  );

  const selectedEventPhotoCount = galleryPhotos.filter((photo) =>
    photo.path.startsWith(`photos/${selectedEventToDelete}/`)
  ).length;

  return (
    <main className="min-h-screen bg-slate-100 p-5 md:p-10">
      <div className="max-w-6xl mx-auto">

        {/* HEADER */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-10">
          <div>
            <h1 className="text-3xl md:text-4xl font-black">
              Click Cadets Admin
            </h1>
            <p className="text-slate-500 mt-1">
              Manage bookings, team and gallery
            </p>
          </div>

          <button
            onClick={logout}
            className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold"
          >
            Logout
          </button>
        </div>

        {/* BOOKINGS */}
        <section className="bg-white rounded-2xl shadow p-6 mb-8">
          <div className="flex justify-between items-center flex-wrap gap-3 mb-5">
            <h2 className="text-2xl font-bold">Booking Requests</h2>

            <button
              onClick={getBookings}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg"
            >
              Refresh
            </button>
          </div>

          {bookings.length === 0 ? (
            <p className="text-slate-500">No bookings found.</p>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <div key={booking.id} className="border rounded-xl p-4">
                  <div className="grid md:grid-cols-2 gap-3">
                    {Object.entries(booking)
                      .filter(
                        ([key]) => !["id", "created_at"].includes(key)
                      )
                      .map(([key, value]) => (
                        <p key={key} className="text-sm break-words">
                          <strong>{key.replaceAll("_", " ")}:</strong>{" "}
                          {String(value ?? "-")}
                        </p>
                      ))}
                  </div>

                  <div className="mt-4">
                    <label className="font-semibold text-sm">
                      Booking Status
                    </label>

                    <select
                      value={booking.status || "Pending"}
                      onChange={(e) =>
                        updateBookingStatus(booking.id, e.target.value)
                      }
                      className="block mt-2 border rounded-lg p-2"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* TEAM MANAGEMENT */}
        <section className="bg-white rounded-2xl shadow p-6 mb-8">
          <h2 className="text-2xl font-bold mb-2">
            Team Management
          </h2>

          <p className="text-slate-500 mb-5">
            Select a member from the list and add them to your team.
          </p>

          <form onSubmit={addTeamMember} className="space-y-3 mb-6">

            <div>
              <label className="block font-semibold mb-2">
                Select Team Member
              </label>

              <select
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="w-full border rounded-xl p-3 bg-white"
                required
              >
                <option value="">Choose a name</option>

                {availableTeamNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              {availableTeamNames.length === 0 && (
                <p className="text-green-600 text-sm mt-2">
                  All listed members have been added.
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold mb-2">
                Select Role
              </label>

              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                className="w-full border rounded-xl p-3"
              >
                <option value="Photographer">Photographer</option>
                <option value="Videographer">Videographer</option>
                <option value="Both">Both</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={addingMember || !memberName}
              className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
            >
              {addingMember ? "Adding..." : "Add Team Member"}
            </button>
          </form>

          <div>
            <h3 className="font-bold text-lg mb-3">
              Added Team Members ({team.length})
            </h3>

            {team.length === 0 ? (
              <p className="text-slate-500">
                No team members added yet.
              </p>
            ) : (
              <div className="space-y-3">
                {team.map((member) => (
                  <div
                    key={member.id}
                    className="border rounded-xl p-4 flex justify-between gap-3"
                  >
                    <span className="font-semibold">{member.name}</span>
                    <span className="text-slate-500">{member.role}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* GALLERY UPLOAD */}
        <section className="bg-white rounded-2xl shadow p-6 mb-8">
          <h2 className="text-2xl font-bold mb-2">
            Gallery Management
          </h2>

          <p className="text-slate-500 mb-6">
            Type an event name and upload its complete photo folder.
          </p>

          <div className="border rounded-xl p-5 space-y-4">
            <div>
              <label className="block font-semibold mb-2">
                Event Name
              </label>

              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Example: Freshers 2027"
                className="w-full border rounded-xl p-3"
              />
            </div>

            <div>
              <label className="block font-semibold mb-2">
                Choose Complete Folder
              </label>

              <input
                id="event-folder-upload"
                type="file"
                accept="image/*"
                multiple
                ref={(input) => {
                  if (input) {
                    input.setAttribute("webkitdirectory", "");
                  }
                }}
                onChange={(e) => setSelectedPhotos(e.target.files)}
                className="w-full border rounded-xl p-3"
              />

              <p className="text-sm text-slate-500 mt-2">
                Images only. Maximum image size: 10 MB.
              </p>
            </div>

            {selectedPhotos && (
              <p className="text-sm text-blue-600 font-semibold">
                {selectedPhotos.length} file(s) selected
              </p>
            )}

            <button
              onClick={uploadEvent}
              disabled={uploading}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
            >
              {uploading
                ? "Uploading Photos..."
                : "Create Event & Upload Photos"}
            </button>
          </div>
        </section>

        {/* DELETE ENTIRE EVENT */}
        <section className="bg-white rounded-2xl shadow p-6 mb-8 border border-red-100">
          <h2 className="text-2xl font-bold text-red-600 mb-2">
            Delete Entire Event
          </h2>

          <p className="text-slate-500 mb-5">
            Events created by admin will automatically appear here.
          </p>

          <div className="space-y-4">
            <select
              value={selectedEventToDelete}
              onChange={(e) => setSelectedEventToDelete(e.target.value)}
              className="w-full border border-slate-300 rounded-xl p-3 bg-white text-black cursor-pointer"
              disabled={deletingEvent}
            >
              <option value="">Select an event</option>

              {galleryEvents.map((event) => (
                <option key={event.id} value={event.folder_name}>
                  {event.name}
                </option>
              ))}
            </select>

            <p className="text-sm text-slate-500">
              {loadingGallery
                ? "Loading events..."
                : `${galleryEvents.length} event(s) available`}
            </p>

            {galleryEvents.length > 0 && (
              <div className="border rounded-xl p-3">
                <p className="font-semibold text-sm mb-2">
                  Created Events:
                </p>

                {galleryEvents.map((event) => (
                  <p key={event.id} className="text-sm text-slate-600">
                    • {event.name}
                  </p>
                ))}
              </div>
            )}

            {selectedEventToDelete && (
              <p className="text-sm text-red-600">
                Photos found: {selectedEventPhotoCount}
              </p>
            )}

            <button
              onClick={deleteEntireEvent}
              disabled={!selectedEventToDelete || deletingEvent}
              className="w-full bg-red-600 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
            >
              {deletingEvent ? "Deleting..." : "Delete Entire Event"}
            </button>

            <button
              onClick={getGalleryPhotos}
              disabled={loadingGallery}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-xl font-bold disabled:opacity-50"
            >
              {loadingGallery ? "Refreshing..." : "Refresh Events"}
            </button>
          </div>
        </section>

        {/* MANAGE UPLOADED PHOTOS */}
        <section className="bg-white rounded-2xl shadow p-6 mb-8">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <h2 className="text-2xl font-bold">
                Manage Uploaded Photos
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                View and delete individual photos.
              </p>
            </div>

            <button
              onClick={getGalleryPhotos}
              disabled={loadingGallery}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {loadingGallery ? "Refreshing..." : "Refresh Photos"}
            </button>
          </div>

          {loadingGallery ? (
            <p className="text-slate-500">Loading gallery...</p>
          ) : galleryPhotos.length === 0 ? (
            <p className="text-slate-500">No uploaded photos found.</p>
          ) : (
            <div className="space-y-8">
              {Object.entries(groupedPhotos).map(([event, photos]) => (
                <div key={event}>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold">{event}</h3>
                    <span className="text-sm text-slate-500">
                      {photos.length} photo(s)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {photos.map((photo) => (
                      <div
                        key={photo.path}
                        className="border rounded-xl overflow-hidden"
                      >
                        <img
                          src={photo.url}
                          alt={photo.name}
                          className="w-full aspect-square object-cover"
                          loading="lazy"
                        />

                        <div className="p-3">
                          <p
                            className="text-xs text-slate-500 truncate mb-3"
                            title={photo.name}
                          >
                            {photo.name}
                          </p>

                          <button
                            onClick={() => deletePhoto(photo)}
                            disabled={
                              deletingPhoto !== null || deletingEvent
                            }
                            className="w-full bg-red-600 text-white text-sm font-bold py-2 rounded-lg disabled:opacity-50"
                          >
                            {deletingPhoto === photo.path
                              ? "Deleting..."
                              : "Delete Photo"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
