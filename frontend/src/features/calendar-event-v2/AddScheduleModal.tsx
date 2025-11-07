"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import dayjs from "dayjs";
import { getAppointmentAvailability } from "./api/get-calendar-availability";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);

function adjustToLocalDate(date: Date | undefined): string {
  if (!date) return "";
  const adjusted = dayjs(date).add(1, "day");
  return adjusted.format("YYYY-MM-DD");
}


export default function AddScheduleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>("");
  const [popDate, setPopDate] = useState<string>("");
  const [popTimezone, setPopTimezone] = useState<string>("");
  const [slots, setSlots] = useState<any[]>([]);

  // Format slot labels
  const formatSlotLabel = (start: string, end: string) => {
    const s = dayjs(start).format("hh:mm A");
    const e = dayjs(end).format("hh:mm A");
    return `${s} - ${e}`;
  };

  const loadSlots = async (calendarId: string, dateYmd: string, timezone?: string) => {
    const raw = await getAppointmentAvailability(calendarId, dateYmd, timezone);
    const normalized = raw.map((s: any) => ({
      start: s.start,
      end: s.end,
      label: formatSlotLabel(s.start, s.end),
    }));
    setSlots(normalized);
  };

  const handleDateChange = (ymd: string) => {
    setPopDate(adjustToLocalDate(ymd as any));
    if (selectedCalendarId && popTimezone) {
      loadSlots(selectedCalendarId, ymd, popTimezone);
    }
  };

  const handleTimezoneChange = (tz: string) => {
    setPopTimezone(tz);
    if (selectedCalendarId && popDate) {
      loadSlots(selectedCalendarId, popDate, tz);
    }
  };

  const handleCalendarChange = (id: string) => {
    setSelectedCalendarId(id);
    // DO NOT LOAD HERE — wait until date+timezone are selected
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Schedule</DialogTitle>
        </DialogHeader>

        {/* Calendar Select */}
        <Select onValueChange={handleCalendarChange}>
          <SelectTrigger><SelectValue placeholder="Select Calendar" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Calendar 1</SelectItem>
            <SelectItem value="2">Calendar 2</SelectItem>
          </SelectContent>
        </Select>

        {/* Date Picker */}
        <Calendar
          mode="single"
          selected={popDate ? new Date(popDate) : undefined}
          onSelect={(date) => {
            if (!date) return;
            handleDateChange(dayjs.utc(date).format("YYYY-MM-DD"));
          }}
        />

        {/* Timezone Select */}
        <Select onValueChange={handleTimezoneChange}>
          <SelectTrigger><SelectValue placeholder="Select Timezone" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Asia/Kolkata">Asia/Kolkata</SelectItem>
            <SelectItem value="UTC">UTC</SelectItem>
          </SelectContent>
        </Select>

        {/* Slots Dropdown */}
        <Select>
          <SelectTrigger><SelectValue placeholder="Select Slot" /></SelectTrigger>
          <SelectContent>
            {slots.length === 0 && <div className="px-3 py-2 text-sm text-muted-foreground">No slots available</div>}
            {slots.map((slot, idx) => (
              <SelectItem key={idx} value={slot.start + "_" + slot.end}>
                {slot.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button onClick={onClose}>Close</Button>
      </DialogContent>
    </Dialog>
  );
}