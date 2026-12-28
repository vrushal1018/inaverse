export type HolidayEntry = {
  date: string; // YYYY-MM-DD
  day: string;
  name: string;
};

export type HolidayRegion = {
  name: string;
  note: string;
  holidays: HolidayEntry[];
};

const OPTIONAL_NOTE = "1 Day Leave is Optional — Any employee can avail as per religion/caste.";

export const HOLIDAY_CALENDAR_2027: HolidayRegion[] = [
  {
    name: "Maharashtra",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-01", day: "Friday", name: "New Year" },
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-03-10", day: "Wednesday", name: "Id-ul-Fitr" },
      { date: "2027-03-22", day: "Monday", name: "Holi" },
      { date: "2027-03-26", day: "Friday", name: "Good Friday" },
      { date: "2027-04-07", day: "Wednesday", name: "Gudi Padwa" },
      { date: "2027-05-01", day: "Saturday", name: "Maharashtra Day / Labour Day" },
      { date: "2027-08-17", day: "Tuesday", name: "Raksha Bandhan" },
      { date: "2027-08-25", day: "Wednesday", name: "Janmashtami" },
      { date: "2027-09-04", day: "Saturday", name: "Ganesh Chaturthi" },
      { date: "2027-10-02", day: "Saturday", name: "Gandhi Jayanti" },
      { date: "2027-10-29", day: "Friday", name: "Lakshmi Pujan" },
      { date: "2027-10-30", day: "Saturday", name: "Diwali (Bali Pratipada)" }
    ]
  },
  {
    name: "Gujarat",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-01", day: "Friday", name: "New Year" },
      { date: "2027-01-14", day: "Thursday", name: "Uttarayan" },
      { date: "2027-01-15", day: "Friday", name: "Uttarayan (Vashi) 2nd Day" },
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-03-06", day: "Saturday", name: "Maha Shivaratri" },
      { date: "2027-03-23", day: "Tuesday", name: "Holi" },
      { date: "2027-03-26", day: "Friday", name: "Good Friday" },
      { date: "2027-08-17", day: "Tuesday", name: "Raksha Bandhan" },
      { date: "2027-08-25", day: "Wednesday", name: "Janmashtami" },
      { date: "2027-10-02", day: "Saturday", name: "Gandhi Jayanti" },
      { date: "2027-10-28", day: "Thursday", name: "Choti Diwali" },
      { date: "2027-10-29", day: "Friday", name: "Diwali" },
      { date: "2027-10-30", day: "Saturday", name: "Gujarati New Year" }
    ]
  },
  {
    name: "Kolkata",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-01", day: "Friday", name: "New Year" },
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-02-11", day: "Thursday", name: "Saraswati Puja" },
      { date: "2027-03-22", day: "Monday", name: "Holi" },
      { date: "2027-03-26", day: "Friday", name: "Good Friday" },
      { date: "2027-04-15", day: "Thursday", name: "Bengali New Year" },
      { date: "2027-05-01", day: "Saturday", name: "May Day" },
      { date: "2027-10-02", day: "Saturday", name: "Gandhiji's Birthday" },
      { date: "2027-10-06", day: "Wednesday", name: "Durga Saptami" },
      { date: "2027-10-07", day: "Thursday", name: "Durga Ashtami" },
      { date: "2027-10-08", day: "Friday", name: "Durga Navami" },
      { date: "2027-10-14", day: "Thursday", name: "Laxmi Puja" },
      { date: "2027-10-29", day: "Friday", name: "Diwali" }
    ]
  },
  {
    name: "Chennai",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-01", day: "Friday", name: "New Year's Day" },
      { date: "2027-01-15", day: "Friday", name: "Pongal Festival" },
      { date: "2027-01-16", day: "Saturday", name: "Thiruvalluvar Day" },
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-03-10", day: "Wednesday", name: "Ramzan" },
      { date: "2027-03-26", day: "Friday", name: "Good Friday" },
      { date: "2027-05-01", day: "Saturday", name: "May Day" },
      { date: "2027-09-04", day: "Saturday", name: "Vinayagar Chaturthi" },
      { date: "2027-10-02", day: "Saturday", name: "Gandhi Jayanti" },
      { date: "2027-10-08", day: "Friday", name: "Ayutha Pooja" },
      { date: "2027-10-09", day: "Saturday", name: "Vijaya Dasami" },
      { date: "2027-10-28", day: "Thursday", name: "Diwali" },
      { date: "2027-12-25", day: "Saturday", name: "Christmas" }
    ]
  },
  {
    name: "Noida",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-01", day: "Friday", name: "New Year" },
      { date: "2027-01-14", day: "Thursday", name: "Makar Sankranti" },
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-03-22", day: "Monday", name: "Holi" },
      { date: "2027-03-26", day: "Friday", name: "Good Friday" },
      { date: "2027-04-15", day: "Thursday", name: "Ram Navami" },
      { date: "2027-05-17", day: "Monday", name: "Eid" },
      { date: "2027-08-17", day: "Tuesday", name: "Rakhi" },
      { date: "2027-08-24", day: "Tuesday", name: "Janmashtami" },
      { date: "2027-10-08", day: "Friday", name: "Ram Navami / Dussehra" },
      { date: "2027-10-29", day: "Friday", name: "Diwali" },
      { date: "2027-11-01", day: "Monday", name: "Bhai Dooj" },
      { date: "2027-11-24", day: "Wednesday", name: "Guru Nanak Jayanti" }
    ]
  },
  {
    name: "Indore",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-01", day: "Friday", name: "New Year" },
      { date: "2027-01-14", day: "Thursday", name: "Sankranti (Lohri)" },
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-03-06", day: "Saturday", name: "Maha Shivaratri" },
      { date: "2027-03-22", day: "Monday", name: "Holi" },
      { date: "2027-04-15", day: "Thursday", name: "Ram Navami" },
      { date: "2027-05-01", day: "Saturday", name: "Labour Day" },
      { date: "2027-08-17", day: "Tuesday", name: "Rakhi" },
      { date: "2027-08-25", day: "Wednesday", name: "Janmashtami" },
      { date: "2027-10-02", day: "Saturday", name: "Gandhi Jayanti" },
      { date: "2027-10-08", day: "Friday", name: "Maha Navami" },
      { date: "2027-10-29", day: "Friday", name: "Deepawali" },
      { date: "2027-10-30", day: "Saturday", name: "Govardhan Puja" }
    ]
  },
  {
    name: "Cochin",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-03-06", day: "Saturday", name: "Maha Shivaratri" },
      { date: "2027-03-10", day: "Wednesday", name: "Id-ul-Fitr" },
      { date: "2027-03-26", day: "Friday", name: "Good Friday" },
      { date: "2027-04-15", day: "Thursday", name: "Vishu" },
      { date: "2027-05-01", day: "Saturday", name: "May Day" },
      { date: "2027-05-17", day: "Monday", name: "Id-ul-Adha (Bakrid)" },
      { date: "2027-08-24", day: "Tuesday", name: "Sreekrishna Jayanthi" },
      { date: "2027-09-13", day: "Monday", name: "Third Onam" },
      { date: "2027-09-14", day: "Tuesday", name: "Fourth Onam" },
      { date: "2027-10-02", day: "Saturday", name: "Gandhi Jayanti" },
      { date: "2027-10-28", day: "Thursday", name: "Deepavali" },
      { date: "2027-12-25", day: "Saturday", name: "Christmas" }
    ]
  },
  {
    name: "Bengaluru",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-01", day: "Friday", name: "New Year" },
      { date: "2027-01-15", day: "Friday", name: "Pongal" },
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-03-10", day: "Wednesday", name: "Ramzan" },
      { date: "2027-03-26", day: "Friday", name: "Good Friday" },
      { date: "2027-04-07", day: "Wednesday", name: "Ugadi" },
      { date: "2027-05-01", day: "Saturday", name: "Labour Day" },
      { date: "2027-05-17", day: "Monday", name: "Bakrid" },
      { date: "2027-06-16", day: "Wednesday", name: "Last Day of Moharam" },
      { date: "2027-09-04", day: "Saturday", name: "Ganesha Chaturthi" },
      { date: "2027-10-02", day: "Saturday", name: "Gandhi Jayanti" },
      { date: "2027-10-30", day: "Saturday", name: "Diwali" },
      { date: "2027-11-01", day: "Monday", name: "Kannada Rajyotsava" }
    ]
  },
  {
    name: "Hyderabad",
    note: OPTIONAL_NOTE,
    holidays: [
      { date: "2027-01-01", day: "Friday", name: "New Year" },
      { date: "2027-01-14", day: "Thursday", name: "Bhogi" },
      { date: "2027-01-15", day: "Friday", name: "Sankranti" },
      { date: "2027-01-26", day: "Tuesday", name: "Republic Day" },
      { date: "2027-02-04", day: "Thursday", name: "Maha Shivaratri" },
      { date: "2027-04-03", day: "Saturday", name: "Good Friday" },
      { date: "2027-04-07", day: "Wednesday", name: "Ugadi" },
      { date: "2027-05-01", day: "Saturday", name: "May Day" },
      { date: "2027-06-02", day: "Wednesday", name: "Telangana Formation Day" },
      { date: "2027-09-04", day: "Saturday", name: "Vinayaka Chavithi" },
      { date: "2027-10-02", day: "Saturday", name: "Gandhi Jayanti" },
      { date: "2027-10-08", day: "Friday", name: "Vijay Dashami" },
      { date: "2027-10-30", day: "Saturday", name: "Diwali" }
    ]
  }
];

export function formatHolidayDate(iso: string) {
  return new Date(`${iso}T12:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata"
  });
}

export function getNextHoliday(regionName = "Maharashtra", now = new Date()) {
  const todayIso = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const region = HOLIDAY_CALENDAR_2027.find((r) => r.name === regionName) ?? HOLIDAY_CALENDAR_2027[0];
  const upcoming = region.holidays.filter((h) => h.date >= todayIso);
  const next = upcoming[0] ?? region.holidays[0];
  const after = upcoming[1];
  return {
    region: region.name,
    date: `${formatHolidayDate(next.date)} · ${next.day.slice(0, 3)}`,
    name: after ? `${next.name} · then ${formatHolidayDate(after.date)}` : next.name,
    iso: next.date
  };
}

