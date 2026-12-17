
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../lib/supabase";
import Camera3D from "../components/Camera3D";

export default function Home() {
  const [team, setTeam] = useState<any[]>([]);
  const [galleryPhotos, setGalleryPhotos] = useState<any[]>([]);
  const [galleryEvents, setGalleryEvents] = useState<string[]>([]);
  const [selectedEvent, setSelectedEvent] = useState("All Events");
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);

  const [isVerified, setIsVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [accessCode, setAccessCode] = useState("");

  useEffect(() => {
    async function getTeam() {
      const { data, error } = await supabase
        .from("team_members")
        .select("id, name, role, active")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Could not load team:", error.message);
      } else {
        setTeam(data || []);
      }
    }

    async function getGallery() {
      const isImageFile = (name: string) =>
        /\.(jpg|jpeg|png|webp|gif|avif|heic)$/i.test(name);

      const { data: events, error: eventsError } = await supabase
        .from("gallery_events")
        .select("name, folder_name")
        .order("created_at", { ascending: false });

      if (eventsError) {
        console.error("Could not load events:", eventsError.message);
      }

      const eventList = events || [];
      setGalleryEvents(eventList.map((event) => event.name));

      const { data, error } = await supabase.storage
        .from("gallery")
        .list("photos", {
          limit: 100,
          sortBy: {
            column: "created_at",
            order: "desc",
          },
        });

      if (error) {
        console.error("Could not load gallery:", error.message);
        setGalleryPhotos([]);
        return;
      }

      const items = data || [];

      const folders = items.filter(
        (item) => !item.id && !item.metadata && item.name
      );

      const rootFiles = items.filter(
        (item) =>
          (item.id || item.metadata) &&
          item.name &&
          isImageFile(item.name)
      );

      const allPhotos: any[] = [];

      for (const photo of rootFiles) {
        const { data: urlData } = supabase.storage
          .from("gallery")
          .getPublicUrl(`photos/${photo.name}`);

        allPhotos.push({
          name: photo.name,
          path: `photos/${photo.name}`,
          event: "Other Photos",
          url: urlData.publicUrl,
        });
      }

      for (const folder of folders) {
        const folderPath = `photos/${folder.name}`;

        const { data: files, error: folderError } =
          await supabase.storage.from("gallery").list(folderPath, {
            limit: 100,
            sortBy: {
              column: "created_at",
              order: "desc",
            },
          });

        if (folderError) {
          console.error(
            `Could not load ${folder.name}:`,
            folderError.message
          );
          continue;
        }

        const matchingEvent = eventList.find(
          (event) => event.folder_name === folder.name
        );

        const eventName =
          matchingEvent?.name ||
          folder.name
            .replace(/[-_]+/g, " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());

        for (const photo of files || []) {
          if (
            !photo.name ||
            (!photo.id && !photo.metadata) ||
            !isImageFile(photo.name)
          ) {
            continue;
          }

          const photoPath = `${folderPath}/${photo.name}`;

          const { data: urlData } = supabase.storage
            .from("gallery")
            .getPublicUrl(photoPath);

          allPhotos.push({
            name: photo.name,
            path: photoPath,
            event: eventName,
            url: urlData.publicUrl,
          });
        }
      }

      setGalleryPhotos(allPhotos);
    }

    getTeam();
    getGallery();
  }, []);

  const eventNames = Array.from(
    new Set([
      ...galleryEvents,
      ...galleryPhotos.map((photo) => photo.event),
    ])
  ).sort();

  const filteredPhotos =
    selectedEvent === "All Events"
      ? galleryPhotos
      : galleryPhotos.filter(
          (photo) => photo.event === selectedEvent
        );

  async function verifyAccess(department: string, code: string) {
    if (!department || !code.trim()) {
      alert("Please select your branch and enter the access code.");
      return;
    }

    setVerifying(true);

    const { data, error } = await supabase.rpc("verify_branch_code", {
      p_department: department,
      p_access_code: code.trim(),
    });

    setVerifying(false);

    if (error) {
      alert("Verification failed: " + error.message);
      return;
    }

    if (data === true) {
      setIsVerified(true);
    } else {
      setIsVerified(false);
      alert("Incorrect branch access code.");
    }
  }

  async function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const { error } = await supabase.rpc("submit_faculty_booking", {
      p_event_name: String(formData.get("event_name") ?? ""),
      p_event_type: String(formData.get("event_type") ?? ""),
      p_department: selectedDepartment,
      p_access_code: accessCode,
      p_event_date: String(formData.get("event_date") ?? ""),
      p_venue: String(formData.get("venue") ?? ""),
      p_coverage: String(formData.get("coverage") ?? ""),
      p_contact_person: String(formData.get("contact_person") ?? ""),
      p_phone: String(formData.get("phone") ?? ""),
      p_additional_details: String(
        formData.get("additional_details") ?? ""
      ),
    });

    if (error) {
      alert("Booking failed: " + error.message);
    } else {
      alert("Booking submitted successfully!");
      form.reset();
      setIsVerified(false);
      setSelectedDepartment("");
      setAccessCode("");
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#050816] text-white selection:bg-cyan-300 selection:text-slate-950">

      {/* Navigation */}
      <nav className="sticky top-0 z-50 flex items-center gap-3 border-b border-white/10 bg-[#050816]/80 px-4 py-4 backdrop-blur-2xl md:px-12">
        <img
          src="/click-cadets-logo.jpeg"
          alt="Click Cadets Logo"
          className="h-12 w-auto rounded-lg object-contain md:h-14"
        />

        <img
          src="/anurag-logo.svg"
          alt="Anurag University Logo"
          className="h-10 w-auto object-contain md:h-12"
        />

        <div className="ml-auto hidden items-center gap-7 text-sm font-semibold text-slate-200 md:flex">
          <a className="transition hover:text-cyan-300" href="#home">Home</a>
          <a className="transition hover:text-cyan-300" href="#achievements">Achievements</a>
          <a className="transition hover:text-cyan-300" href="#gallery">Gallery</a>
          <a className="transition hover:text-cyan-300" href="#team">Our Team</a>
          <a
            href="#booking"
            className="rounded-full border border-cyan-300/50 bg-cyan-300/10 px-6 py-3 text-cyan-200 shadow-[0_0_25px_rgba(34,211,238,0.18)] transition hover:bg-cyan-300 hover:text-slate-950"
          >
            Book Us ↗
          </a>
        </div>
      </nav>

      {/* Hero with actual 3D camera */}
      <section
        id="home"
        className="relative isolate overflow-hidden px-6 py-20 md:px-16 md:py-28"
      >
        <div className="pointer-events-none absolute -left-40 top-10 h-80 w-80 rounded-full bg-blue-600/20 blur-[110px]" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-cyan-400/15 blur-[120px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">

          <div className="relative z-10">
            <p className="mb-6 inline-flex items-center gap-3 rounded-full border border-cyan-300/25 bg-cyan-300/5 px-4 py-2 text-xs font-bold tracking-[0.28em] text-cyan-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" />
              OFFICIAL PHOTOGRAPHY CLUB
            </p>

            <h1 className="text-5xl font-black leading-[1.05] tracking-tight md:text-7xl lg:text-8xl">
              Every Moment.
              <br />
              <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                A Story.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-400 md:text-xl">
              We capture the moments that make college life unforgettable.
              Photography, filmmaking and creativity come together at Click Cadets.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#gallery"
                className="rounded-full bg-gradient-to-r from-cyan-300 to-blue-500 px-7 py-4 font-extrabold text-slate-950 shadow-[0_0_35px_rgba(34,211,238,0.28)] transition hover:-translate-y-1"
              >
                Explore Gallery ↗
              </a>

              <a
                href="#booking"
                className="rounded-full border border-white/20 bg-white/5 px-7 py-4 font-bold text-white backdrop-blur-xl transition hover:border-cyan-300/60 hover:bg-cyan-300/10"
              >
                Book a Photographer
              </a>
            </div>

            <div className="mt-12 flex items-center gap-4 text-xs font-semibold tracking-[0.22em] text-slate-500">
              <span className="h-px w-12 bg-cyan-300" />
              CAPTURE. CREATE. INSPIRE.
            </div>
          </div>

          {/* 3D Camera Canvas */}
          <div className="relative mx-auto w-full max-w-xl">
            <Camera3D />

            <div className="absolute -right-2 top-8 rounded-2xl border border-cyan-200/30 bg-[#0b1730]/90 px-4 py-3 shadow-[0_0_35px_rgba(34,211,238,0.18)] backdrop-blur-xl md:-right-5">
              <p className="text-xs tracking-widest text-cyan-200">FOCUS</p>
              <p className="text-xl font-black">∞</p>
            </div>

            <div className="absolute -bottom-2 left-2 rounded-2xl border border-white/15 bg-[#10172d]/90 px-5 py-4 shadow-2xl backdrop-blur-xl md:-left-5">
              <p className="text-xs text-slate-400">OUR CREATIVE DNA</p>
              <p className="mt-1 font-bold text-white">
                Photography · Film · Art
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* About */}
      <section className="border-y border-white/10 bg-[#0a1022] px-6 py-20 text-center md:px-16">
        <p className="text-sm font-bold tracking-widest text-cyan-300">
          WHO WE ARE
        </p>

        <h2 className="mt-3 text-3xl font-black text-white md:text-4xl">
          More Than Just Photography
        </h2>

        <p className="mx-auto mt-5 max-w-2xl leading-relaxed text-slate-400">
          Click Cadets is a creative photography and videography club
          dedicated to documenting college life, celebrating achievements
          and preserving memories.
        </p>
      </section>

      {/* Achievements */}
      <section id="achievements" className="px-6 py-20 md:px-16">
        <p className="text-sm font-bold tracking-widest text-cyan-300">
          OUR JOURNEY
        </p>

        <h2 className="mt-3 text-4xl font-black text-white">
          Our Achievements
        </h2>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            "Awards & Recognition",
            "Events Covered",
            "Club Milestones",
          ].map((item) => (
            <div
              key={item}
              className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-8 shadow-xl shadow-black/20 transition duration-300 hover:-translate-y-2 hover:border-cyan-300/40 hover:shadow-cyan-950/40"
            >
              <div className="mb-4 text-3xl text-cyan-300">✦</div>
              <h3 className="text-xl font-bold text-white">{item}</h3>
              <p className="mt-3 text-sm text-slate-400">
                Discover the journey and accomplishments of Click Cadets.
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Gallery */}
      <section
        id="gallery"
        className="border-y border-white/10 bg-[#080e1e] px-6 py-20 md:px-16"
      >
        <p className="text-sm font-bold tracking-widest text-cyan-300">
          OUR WORK
        </p>

        <h2 className="mt-3 text-4xl font-black text-white">
          Captured Moments
        </h2>

        <p className="mt-3 text-slate-400">
          Memories from the events we cover.
        </p>

        <div className="mt-8 max-w-xs">
          <label className="mb-2 block font-semibold text-slate-200">
            Filter Photos by Event
          </label>

          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#101a31] p-3 text-white outline-none focus:border-cyan-300"
          >
            <option value="All Events">All Events</option>

            {eventNames.map((eventName) => (
              <option key={eventName} value={eventName}>
                {eventName}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-10 grid grid-cols-5 gap-2 md:grid-cols-10">
          {galleryPhotos.length === 0 ? (
            <p className="col-span-full text-slate-500">
              Our gallery photos will be updated soon.
            </p>
          ) : filteredPhotos.length === 0 ? (
            <p className="col-span-full text-slate-500">
              No photos available for this event yet.
            </p>
          ) : (
            filteredPhotos.map((photo) => (
              <div
                key={photo.path}
                className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] shadow-lg shadow-black/20"
              >
                <img
                  src={photo.url}
                  alt={`${photo.event} - Click Cadets event photography`}
                  loading="lazy"
                  onClick={() => setSelectedPhoto(photo)}
                  className="aspect-square w-full cursor-pointer object-cover transition hover:opacity-80"
                />

                <div className="p-2">
                  <p className="truncate text-xs font-semibold text-slate-200">
                    {photo.event}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Large Photo Preview */}
        {selectedPhoto && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 backdrop-blur-xl"
            onClick={() => setSelectedPhoto(null)}
          >
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              className="absolute right-6 top-5 text-4xl font-bold text-white hover:text-red-400"
              aria-label="Close photo"
            >
              &times;
            </button>

            <img
              src={selectedPhoto.url}
              alt={selectedPhoto.event}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85vh] max-w-full rounded-lg object-contain"
            />

            <p className="absolute bottom-4 text-sm font-semibold text-white">
              {selectedPhoto.event}
            </p>
          </div>
        )}
      </section>

      {/* Booking */}
      <section
        id="booking"
        className="border-y border-white/10 px-6 py-20 md:px-16"
      >
        <div className="rounded-3xl border border-cyan-200/20 bg-gradient-to-br from-[#102a54] via-[#123d70] to-[#321d5c] p-8 text-white shadow-[0_25px_90px_rgba(34,211,238,0.12)] md:p-14">
          <div className="text-center">
            <p className="text-sm font-bold tracking-widest text-cyan-200">
              HAVE AN EVENT?
            </p>

            <h2 className="mt-4 text-3xl font-black text-white md:text-5xl">
              Let Us Capture It.
            </h2>

            <p className="mt-5 text-blue-100">
              Book Click Cadets for your department&apos;s next event.
            </p>
          </div>

          <form
            className="mx-auto mt-10 max-w-2xl space-y-5 rounded-2xl border border-white/15 bg-[#080f20]/95 p-6 text-white shadow-2xl backdrop-blur-xl md:p-8"
            onSubmit={handleBooking}
          >
            <div>
              <label className="mb-2 block font-semibold text-slate-200">
                Department / Branch
              </label>

              <select
                required
                value={selectedDepartment}
                onChange={(e) => {
                  setSelectedDepartment(e.target.value);
                  setIsVerified(false);
                }}
                className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
              >
                <option value="">Select your branch / organisation</option>
                <option value="CSE">CSE</option>
                <option value="ECE">ECE</option>
                <option value="CSE-CS">CSE-CS</option>
                <option value="IT">IT</option>
                <option value="CIVIL">CIVIL</option>
                <option value="MECHANICAL">MECHANICAL</option>
                <option value="MBA">MBA</option>
                <option value="BBA">BBA</option>
                <option value="PHARMACY">PHARMACY</option>
                <option value="DS">DS</option>
                <option value="NSS">NSS</option>
                <option value="NCC">NCC</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-200">
                Confidential Branch Code
              </label>

              <input
                required
                type="password"
                value={accessCode}
                onChange={(e) => {
                  setAccessCode(e.target.value);
                  setIsVerified(false);
                }}
                placeholder="Enter your branch access code"
                className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
              />

              <button
                type="button"
                onClick={() => verifyAccess(selectedDepartment, accessCode)}
                disabled={verifying}
                className="mt-4 rounded-xl bg-cyan-300 px-6 py-3 font-bold text-slate-950 transition hover:bg-cyan-200"
              >
                {verifying ? "Verifying..." : "Verify and Continue"}
              </button>
            </div>

            {isVerified && (
              <>
                <div>
                  <label className="mb-2 block font-semibold text-slate-200">
                    Event Name
                  </label>

                  <input
                    required
                    name="event_name"
                    type="text"
                    placeholder="Enter event name"
                    className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-slate-200">
                    Event Type
                  </label>

                  <select
                    required
                    name="event_type"
                    defaultValue=""
                    className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
                  >
                    <option value="" disabled>Select event type</option>
                    <option value="Major Event">Major Event</option>
                    <option value="Minor Event">Minor Event</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-slate-200">
                    Event Date
                  </label>

                  <input
                    required
                    type="date"
                    name="event_date"
                    className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-slate-200">
                    Event Venue
                  </label>

                  <input
                    required
                    type="text"
                    name="venue"
                    className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-slate-200">
                    Coverage Required
                  </label>

                  <select
                    name="coverage"
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
                  >
                    <option value="">Select coverage</option>
                    <option>Photography</option>
                    <option>Videography</option>
                    <option>Both Photography and Videography</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-slate-200">
                    Contact Person
                  </label>

                  <input
                    required
                    type="text"
                    name="contact_person"
                    placeholder="Your name"
                    className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-slate-200">
                    Phone Number
                  </label>

                  <input
                    required
                    type="tel"
                    name="phone"
                    placeholder="Your contact number"
                    className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-semibold text-slate-200">
                    Additional Details
                  </label>

                  <textarea
                    name="additional_details"
                    rows={4}
                    placeholder="Tell us more about your event"
                    className="w-full rounded-xl border border-white/15 bg-[#111b30] p-3 text-white outline-none focus:border-cyan-300"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-cyan-300 to-blue-400 py-4 font-bold text-slate-950 transition hover:brightness-110"
                >
                  Submit Booking Request
                </button>

                <p className="text-center text-sm text-slate-400">
                  Your booking request will be submitted to Click Cadets.
                </p>
              </>
            )}
          </form>
        </div>
      </section>

      {/* Click Cadets Team */}
      <section id="team" className="bg-slate-50 px-6 py-20 md:px-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <p className="text-sm font-bold tracking-widest text-cyan-300">
              THE PEOPLE BEHIND THE LENS
            </p>

            <h2 className="mt-3 text-4xl font-black md:text-5xl">
              Meet Our Team
            </h2>

            <p className="mt-3 text-slate-400">
              One team. Different talents. One creative vision.
            </p>
          </div>

          {/* Leadership */}
          <div className="rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-[#111b3b] via-[#10132d] to-[#071b2e] p-7 text-white shadow-[0_25px_80px_rgba(0,0,0,0.4)] md:p-12">
            <div className="mb-10 text-center">
              <p className="text-sm font-bold tracking-widest text-cyan-200">
                OUR LEADERSHIP
              </p>

              <h3 className="mt-2 text-3xl font-black text-white md:text-4xl">
                Core Team
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-5">
              {[
                { name: "Varun", role: "President", initial: "V", color: "from-blue-500 to-indigo-700" },
                { name: "Mrunalini", role: "Vice President", initial: "M", color: "from-pink-500 to-purple-700" },
                { name: "Thanush", role: "Social Media", initial: "T", color: "from-cyan-500 to-blue-700" },
                { name: "Madhavan", role: "Joint Secretary", initial: "M", color: "from-orange-500 to-red-700" },
                { name: "Jaideep", role: "Chief Editor", initial: "J", color: "from-emerald-500 to-teal-800" },
              ].map((member) => (
                <div
                  key={member.name}
                  className="rounded-2xl border border-white/15 bg-white/[0.06] p-5 text-center shadow-lg backdrop-blur-xl transition duration-300 hover:-translate-y-2 hover:border-cyan-200/50 hover:bg-white/10"
                >
                  <div className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br ${member.color} shadow-lg`}>
                    <span className="text-4xl font-black text-white">
                      {member.initial}
                    </span>
                  </div>

                  <h4 className="mt-4 text-lg font-black">
                    {member.name}
                  </h4>

                  <p className="mt-1 text-sm font-semibold text-cyan-200">
                    {member.role}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Other Team Members */}
          <div className="mt-16">
            <div className="mb-8 text-center">
              <p className="text-sm font-bold tracking-widest text-cyan-300">
                OUR CREATIVE FORCE
              </p>

              <h3 className="mt-2 text-3xl font-black">
                Team Members
              </h3>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {[
                "Pranay",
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
                "Priya",
                "Rishikesh",
                "Rohii",
                "Rohith",
              ].map((name, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-5 py-3 shadow-sm transition hover:-translate-y-1 hover:border-cyan-300/40 hover:bg-white/10"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-700 font-bold text-white">
                    {name.charAt(0).toUpperCase()}
                  </div>

                  <p className="text-sm font-bold text-slate-100">
                    {name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap justify-between gap-4 border-t border-white/10 bg-[#030611] px-6 py-8 md:px-16">
        <h2 className="font-black text-cyan-300">
          CLICK CADETS.
        </h2>

        <p className="text-sm text-slate-500">
          Capture. Create. Inspire.
        </p>

        <p className="text-sm text-slate-500">
          © 2026 Click Cadets
        </p>
      </footer>
    </main>
  );
}
