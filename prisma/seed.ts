import {
  PrismaClient,
  Prisma,
  type Gender as PrismaGender,
} from "@prisma/client";
import { seedRbac } from "./seed-rbac-data";

const prisma = new PrismaClient();

async function seedCompany() {
  await prisma.companyProfile.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: "Sentinel Security Services",
      legalName: "Sentinel Security Services Private Limited",
      email: "operations@sentinelsecurity.example",
      phone: "+91 40 4000 1000",
      address: "4th Floor, Sterling Business Park",
      city: "Hyderabad",
      state: "Telangana",
      pinCode: "500081",
      gstNumber: "36AABCS1429B1ZP",
    },
    update: {},
  });
}

const SHIFTS = [
  { code: "MORNING", name: "Morning Shift", shiftType: "MORNING" as const, startTime: "06:00", endTime: "14:00", durationHours: 8, crossesMidnight: false },
  { code: "EVENING", name: "Evening Shift", shiftType: "EVENING" as const, startTime: "14:00", endTime: "22:00", durationHours: 8, crossesMidnight: false },
  { code: "NIGHT", name: "Night Shift", shiftType: "NIGHT" as const, startTime: "22:00", endTime: "06:00", durationHours: 8, crossesMidnight: true },
  { code: "GENERAL", name: "General Shift", shiftType: "GENERAL" as const, startTime: "09:00", endTime: "18:00", durationHours: 9, crossesMidnight: false },
];

async function seedShifts() {
  for (const shift of SHIFTS) {
    await prisma.shift.upsert({
      where: { code: shift.code },
      create: {
        ...shift,
        graceMinutes: 10,
        lateAfterMinutes: 15,
        earlyGraceMinutes: 15,
        nightAllowanceAmount: shift.shiftType === "NIGHT" ? 250 : 0,
      },
      update: {},
    });
  }
}

const LEAVE_TYPES = [
  { code: "CASUAL", name: "Casual Leave", isPaid: true, maxDaysPerYear: 12 },
  { code: "SICK", name: "Sick Leave", isPaid: true, maxDaysPerYear: 12 },
  { code: "EARNED", name: "Earned Leave", isPaid: true, maxDaysPerYear: 15 },
  { code: "UNPAID", name: "Unpaid Leave", isPaid: false, maxDaysPerYear: null },
  { code: "EMERGENCY", name: "Emergency Leave", isPaid: true, maxDaysPerYear: 6, requiresDocument: true },
];

async function seedLeaveTypes() {
  for (const leaveType of LEAVE_TYPES) {
    await prisma.leaveType.upsert({
      where: { code: leaveType.code },
      create: leaveType,
      update: {},
    });
  }
}

const CLIENTS = [
  {
    code: "CL-001",
    companyName: "Meridian Business Parks",
    businessCategory: "Corporate Office",
    contactPersonName: "Anita Desai",
    contactNumber: "+91 98200 11223",
    email: "facilities@meridianparks.example",
    gstNumber: "27AABCM1234C1Z5",
    billingAddress: "Level 8, Meridian Tower, Bandra Kurla Complex, Mumbai 400051",
    businessAddress: "Level 8, Meridian Tower, Bandra Kurla Complex, Mumbai 400051",
    city: "Mumbai",
    state: "Maharashtra",
    pinCode: "400051",
    status: "ACTIVE" as const,
    locations: [
      { code: "MER-001", name: "Meridian Tower A", address: "Plot 22, BKC, Mumbai 400051", city: "Mumbai", state: "Maharashtra", pinCode: "400051", latitude: 19.0596, longitude: 72.8295, requiredGuards: 12, geofenceRadiusMeters: 150 },
      { code: "MER-002", name: "Meridian Tower B", address: "Plot 23, BKC, Mumbai 400052", city: "Mumbai", state: "Maharashtra", pinCode: "400052", latitude: 19.0611, longitude: 72.8312, requiredGuards: 8, geofenceRadiusMeters: 150 },
    ],
  },
  {
    code: "CL-002",
    companyName: "Sunrise Retail Mall",
    businessCategory: "Shopping Mall",
    contactPersonName: "Rahul Menon",
    contactNumber: "+91 98450 55667",
    email: "ops@sunriseretail.example",
    gstNumber: "29AAECS7788D1Z2",
    billingAddress: "Sunrise Mall, 100 Feet Road, Bengaluru 560038",
    businessAddress: "Sunrise Mall, 100 Feet Road, Bengaluru 560038",
    city: "Bengaluru",
    state: "Karnataka",
    pinCode: "560038",
    status: "ACTIVE" as const,
    locations: [
      { code: "SUN-001", name: "Sunrise Mall Main Entrance", address: "100 Feet Road, Bengaluru 560038", city: "Bengaluru", state: "Karnataka", pinCode: "560038", latitude: 12.9583, longitude: 77.5946, requiredGuards: 16, geofenceRadiusMeters: 200 },
    ],
  },
  {
    code: "CL-003",
    companyName: "Aarogya Multispeciality Hospital",
    businessCategory: "Hospital",
    contactPersonName: "Dr. Kavita Rao",
    contactNumber: "+91 90030 22334",
    email: "security@aarogyahospital.example",
    gstNumber: "36AAGCA4455F1Z8",
    billingAddress: "Plot 22, HITEC City, Hyderabad 500081",
    businessAddress: "Plot 22, HITEC City, Hyderabad 500081",
    city: "Hyderabad",
    state: "Telangana",
    pinCode: "500081",
    status: "ACTIVE" as const,
    locations: [
      { code: "AAR-001", name: "Aarogya Main Campus", address: "Plot 22, HITEC City, Hyderabad 500081", city: "Hyderabad", state: "Telangana", pinCode: "500081", latitude: 17.4435, longitude: 78.3772, requiredGuards: 10, geofenceRadiusMeters: 120 },
    ],
  },
  {
    code: "CL-004",
    companyName: "Vertex Industrial Works",
    businessCategory: "Factory",
    contactPersonName: "Sanjay Kulkarni",
    contactNumber: "+91 98860 99001",
    email: "admin@vertexindustrial.example",
    gstNumber: "27AAECV1122H1Z1",
    billingAddress: "Plot 7, MIDC Chakan Phase II, Pune 410501",
    businessAddress: "Plot 7, MIDC Chakan Phase II, Pune 410501",
    city: "Pune",
    state: "Maharashtra",
    pinCode: "410501",
    status: "ACTIVE" as const,
    locations: [
      { code: "VTX-001", name: "Chakan Plant Gate 1", address: "Plot 7, MIDC Chakan II, Pune 410501", city: "Pune", state: "Maharashtra", pinCode: "410501", latitude: 18.7605, longitude: 73.8636, requiredGuards: 14, geofenceRadiusMeters: 250 },
    ],
  },
  {
    code: "CL-005",
    companyName: "Green Meadows Residences",
    businessCategory: "Residential Society",
    contactPersonName: "Meera Iyer",
    contactNumber: "+91 99400 33445",
    email: "secretary@greenmeadows.example",
    gstNumber: "33AABCG6677J1Z4",
    billingAddress: "Green Meadows, Sarjapur Road, Bengaluru 560103",
    businessAddress: "Green Meadows, Sarjapur Road, Bengaluru 560103",
    city: "Bengaluru",
    state: "Karnataka",
    pinCode: "560103",
    status: "ACTIVE" as const,
    locations: [
      { code: "GMR-001", name: "Green Meadows Main Gate", address: "Sarjapur Road, Bengaluru 560103", city: "Bengaluru", state: "Karnataka", pinCode: "560103", latitude: 12.9081, longitude: 77.6836, requiredGuards: 9, geofenceRadiusMeters: 120 },
    ],
  },
  {
    code: "CL-006",
    companyName: "St. Xavier Education Trust",
    businessCategory: "Educational Institution",
    contactPersonName: "Father Thomas Joseph",
    contactNumber: "+91 98470 11223",
    email: "office@stxavier.example",
    gstNumber: "32AAHCS3344K1Z9",
    billingAddress: "MG Road, Kochi 682035",
    businessAddress: "MG Road, Kochi 682035",
    city: "Kochi",
    state: "Kerala",
    pinCode: "682035",
    status: "ACTIVE" as const,
    locations: [
      { code: "SXM-001", name: "St. Xavier Campus", address: "MG Road, Kochi 682035", city: "Kochi", state: "Kerala", pinCode: "682035", latitude: 9.9312, longitude: 76.2673, requiredGuards: 6, geofenceRadiusMeters: 180 },
    ],
  },
];

async function seedClients() {
  for (const client of CLIENTS) {
    const record = await prisma.client.upsert({
      where: { code: client.code },
      create: {
        code: client.code,
        companyName: client.companyName,
        businessCategory: client.businessCategory,
        contactPersonName: client.contactPersonName,
        contactNumber: client.contactNumber,
        email: client.email,
        gstNumber: client.gstNumber,
        billingAddress: client.billingAddress,
        businessAddress: client.businessAddress,
        city: client.city,
        state: client.state,
        pinCode: client.pinCode,
        status: client.status,
      },
      update: {},
    });

    await prisma.clientContact.upsert({
      where: { id: `${record.id}-primary` },
      create: {
        id: `${record.id}-primary`,
        clientId: record.id,
        name: client.contactPersonName,
        designation: "Facility Manager",
        phoneNumber: client.contactNumber,
        email: client.email,
        isPrimary: true,
      },
      update: {},
    });

    for (const location of client.locations) {
      await prisma.clientLocation.upsert({
        where: { clientId_name: { clientId: record.id, name: location.name } },
        create: {
          clientId: record.id,
          code: location.code,
          name: location.name,
          address: location.address,
          city: location.city,
          state: location.state,
          pinCode: location.pinCode,
          latitude: location.latitude,
          longitude: location.longitude,
          requiredGuards: location.requiredGuards,
          geofenceRadiusMeters: location.geofenceRadiusMeters,
          contactPersonName: client.contactPersonName,
          contactNumber: client.contactNumber,
        },
        update: {},
      });
    }
  }
}

const EMPLOYEES: {
  employeeCode: string;
  fullName: string;
  designation: string;
  mobileNumber: string;
  email: string;
  gender: PrismaGender;
  age: number;
  city: string;
  state: string;
  employmentType: "FULL_TIME" | "PART_TIME";
  experienceYears: number;
  joinOffsetDays: number;
  status?: "ACTIVE" | "INACTIVE";
}[] = [
  { employeeCode: "SEC-0001", fullName: "Ramesh Iyer", designation: "Security Supervisor", mobileNumber: "+91 90000 10001", email: "ramesh.iyer@sentinel.example", gender: "MALE", age: 34, city: "Hyderabad", state: "Telangana", employmentType: "FULL_TIME" as const, experienceYears: 8, joinOffsetDays: -900 },
  { employeeCode: "SEC-0002", fullName: "Sunita Patil", designation: "Security Supervisor", mobileNumber: "+91 90000 10002", email: "sunita.patil@sentinel.example", gender: "FEMALE", age: 31, city: "Pune", state: "Maharashtra", employmentType: "FULL_TIME" as const, experienceYears: 6, joinOffsetDays: -720 },
  { employeeCode: "SEC-0003", fullName: "Imran Sheikh", designation: "Security Guard", mobileNumber: "+91 90000 10003", email: "imran.sheikh@sentinel.example", gender: "MALE", age: 27, city: "Mumbai", state: "Maharashtra", employmentType: "FULL_TIME" as const, experienceYears: 3, joinOffsetDays: -540 },
  { employeeCode: "SEC-0004", fullName: "Lakshmi Narayanan", designation: "Security Guard", mobileNumber: "+91 90000 10004", email: "lakshmi.n@sentinel.example", gender: "FEMALE", age: 25, city: "Bengaluru", state: "Karnataka", employmentType: "FULL_TIME" as const, experienceYears: 2, joinOffsetDays: -430 },
  { employeeCode: "SEC-0005", fullName: "Vikram Singh", designation: "Security Guard", mobileNumber: "+91 90000 10005", email: "vikram.singh@sentinel.example", gender: "MALE", age: 29, city: "Delhi", state: "Delhi", employmentType: "FULL_TIME" as const, experienceYears: 4, joinOffsetDays: -380 },
  { employeeCode: "SEC-0006", fullName: "Farhan Qureshi", designation: "Security Guard", mobileNumber: "+91 90000 10006", email: "farhan.q@sentinel.example", gender: "MALE", age: 26, city: "Hyderabad", state: "Telangana", employmentType: "FULL_TIME" as const, experienceYears: 3, joinOffsetDays: -300 },
  { employeeCode: "SEC-0007", fullName: "Divya Krishnan", designation: "Security Guard", mobileNumber: "+91 90000 10007", email: "divya.k@sentinel.example", gender: "FEMALE", age: 24, city: "Kochi", state: "Kerala", employmentType: "FULL_TIME" as const, experienceYears: 1, joinOffsetDays: -240 },
  { employeeCode: "SEC-0008", fullName: "Prakash Jadhav", designation: "Security Guard", mobileNumber: "+91 90000 10008", email: "prakash.j@sentinel.example", gender: "MALE", age: 33, city: "Pune", state: "Maharashtra", employmentType: "FULL_TIME" as const, experienceYears: 7, joinOffsetDays: -200 },
  { employeeCode: "SEC-0009", fullName: "Anitha George", designation: "Security Guard", mobileNumber: "+91 90000 10009", email: "anitha.g@sentinel.example", gender: "FEMALE", age: 28, city: "Kochi", state: "Kerala", employmentType: "FULL_TIME" as const, experienceYears: 5, joinOffsetDays: -160 },
  { employeeCode: "SEC-0010", fullName: "Mohit Verma", designation: "Security Guard", mobileNumber: "+91 90000 10010", email: "mohit.verma@sentinel.example", gender: "MALE", age: 30, city: "Mumbai", state: "Maharashtra", employmentType: "FULL_TIME" as const, experienceYears: 6, joinOffsetDays: -120 },
  { employeeCode: "SEC-0011", fullName: "Nithya Subramanian", designation: "Security Guard", mobileNumber: "+91 90000 10011", email: "nithya.s@sentinel.example", gender: "FEMALE", age: 23, city: "Bengaluru", state: "Karnataka", employmentType: "FULL_TIME" as const, experienceYears: 1, joinOffsetDays: -90 },
  { employeeCode: "SEC-0012", fullName: "Ganesh Pillai", designation: "Security Guard", mobileNumber: "+91 90000 10012", email: "ganesh.p@sentinel.example", gender: "MALE", age: 35, city: "Pune", state: "Maharashtra", employmentType: "FULL_TIME" as const, experienceYears: 9, joinOffsetDays: -60 },
  { employeeCode: "SEC-0013", fullName: "Rehan Ali", designation: "Security Guard", mobileNumber: "+91 90000 10013", email: "rehan.ali@sentinel.example", gender: "MALE", age: 22, city: "Hyderabad", state: "Telangana", employmentType: "FULL_TIME" as const, experienceYears: 1, joinOffsetDays: -45 },
  { employeeCode: "SEC-0014", fullName: "Meenakshi Rajan", designation: "Security Officer", mobileNumber: "+91 90000 10014", email: "meenakshi.r@sentinel.example", gender: "FEMALE", age: 32, city: "Bengaluru", state: "Karnataka", employmentType: "FULL_TIME" as const, experienceYears: 7, joinOffsetDays: -30 },
  { employeeCode: "SEC-0015", fullName: "Suresh Chandra", designation: "Security Guard", mobileNumber: "+91 90000 10015", email: "suresh.c@sentinel.example", gender: "MALE", age: 45, city: "Delhi", state: "Delhi", employmentType: "PART_TIME" as const, experienceYears: 12, joinOffsetDays: -20, status: "INACTIVE" as const },
  { employeeCode: "SEC-0016", fullName: "Kavya Menon", designation: "Security Guard", mobileNumber: "+91 90000 10016", email: "kavya.m@sentinel.example", gender: "FEMALE", age: 26, city: "Kochi", state: "Kerala", employmentType: "FULL_TIME" as const, experienceYears: 2, joinOffsetDays: -15 },
  { employeeCode: "SEC-0017", fullName: "Arjun Reddy", designation: "Security Guard", mobileNumber: "+91 90000 10017", email: "arjun.reddy@sentinel.example", gender: "MALE", age: 28, city: "Hyderabad", state: "Telangana", employmentType: "FULL_TIME" as const, experienceYears: 4, joinOffsetDays: -10 },
  { employeeCode: "SEC-0018", fullName: "Pooja Bhosale", designation: "Security Guard", mobileNumber: "+91 90000 10018", email: "pooja.b@sentinel.example", gender: "FEMALE", age: 27, city: "Pune", state: "Maharashtra", employmentType: "FULL_TIME" as const, experienceYears: 3, joinOffsetDays: -8 },
];

async function seedEmployees() {
  const today = new Date();
  for (const employee of EMPLOYEES) {
    const joiningDate = new Date(
      today.getTime() + employee.joinOffsetDays * 24 * 60 * 60 * 1000,
    );
    const dob = new Date(
      today.getTime() - (employee.age * 365.25 + 30) * 24 * 60 * 60 * 1000,
    );

    await prisma.employee.upsert({
      where: { employeeCode: employee.employeeCode },
      create: {
        employeeCode: employee.employeeCode,
        fullName: employee.fullName,
        fatherName: `${employee.fullName.split(" ")[0]}'s father`,
        dateOfBirth: dob,
        gender: employee.gender,
        mobileNumber: employee.mobileNumber,
        email: employee.email,
        address: `${employee.city}, ${employee.state}`,
        city: employee.city,
        state: employee.state,
        pinCode: "500001",
        joiningDate,
        employmentType: employee.employmentType,
        experienceYears: employee.experienceYears,
        designation: employee.designation,
        status: employee.status ?? "ACTIVE",
        emergencyContacts: {
          create: {
            name: "Emergency Contact",
            relation: "Spouse",
            phoneNumber: "+91 90000 99999",
            isPrimary: true,
          },
        },
        salaryStructures: {
          create: {
            basic: employee.designation.includes("Supervisor") ? 28000 : 19000,
            hra: employee.designation.includes("Supervisor") ? 6000 : 4000,
            allowances: 2500,
            deductions: 1200,
            overtimeRate: 120,
            grossTotal: employee.designation.includes("Supervisor") ? 36500 : 25500,
            netTotal: employee.designation.includes("Supervisor") ? 35300 : 24300,
            effectiveFrom: joiningDate,
          },
        },
      },
      update: {},
    });
  }
}

const APPLICATIONS = [
  { applicationNumber: "APP-2026-0001", fullName: "Harpreet Singh", mobileNumber: "+91 91000 20001", gender: "MALE" as const, appliedDesignation: "Security Guard", status: "SUBMITTED" as const, city: "Ludhiana", state: "Punjab", experienceYears: 2, highestQualification: "12th Pass" },
  { applicationNumber: "APP-2026-0002", fullName: "Nivedita Das", mobileNumber: "+91 91000 20002", gender: "FEMALE" as const, appliedDesignation: "Security Guard", status: "UNDER_REVIEW" as const, city: "Kolkata", state: "West Bengal", experienceYears: 0, highestQualification: "Graduate" },
  { applicationNumber: "APP-2026-0003", fullName: "Abdul Rahman", mobileNumber: "+91 91000 20003", gender: "MALE" as const, appliedDesignation: "Security Guard", status: "DOCUMENTS_REQUIRED" as const, city: "Hyderabad", state: "Telangana", experienceYears: 4, highestQualification: "Intermediate" },
  { applicationNumber: "APP-2026-0004", fullName: "Sneha Kulkarni", mobileNumber: "+91 91000 20004", gender: "FEMALE" as const, appliedDesignation: "Security Officer", status: "SHORTLISTED" as const, city: "Pune", state: "Maharashtra", experienceYears: 5, highestQualification: "Graduate" },
  { applicationNumber: "APP-2026-0005", fullName: "Yusuf Khan", mobileNumber: "+91 91000 20005", gender: "MALE" as const, appliedDesignation: "Security Guard", status: "INTERVIEW_SCHEDULED" as const, city: "Bengaluru", state: "Karnataka", experienceYears: 3, highestQualification: "12th Pass" },
  { applicationNumber: "APP-2026-0006", fullName: "Ritu Sharma", mobileNumber: "+91 91000 20006", gender: "FEMALE" as const, appliedDesignation: "Security Guard", status: "APPROVED" as const, city: "Jaipur", state: "Rajasthan", experienceYears: 1, highestQualification: "12th Pass" },
  { applicationNumber: "APP-2026-0007", fullName: "Devendra Patil", mobileNumber: "+91 91000 20007", gender: "MALE" as const, appliedDesignation: "Security Guard", status: "REJECTED" as const, city: "Nashik", state: "Maharashtra", experienceYears: 6, highestQualification: "Graduate", rejectionReason: "Police verification failed" },
  { applicationNumber: "APP-2026-0008", fullName: "Aisha Begum", mobileNumber: "+91 91000 20008", gender: "FEMALE" as const, appliedDesignation: "Security Guard", status: "SUBMITTED" as const, city: "Hyderabad", state: "Telangana", experienceYears: 1, highestQualification: "12th Pass" },
  { applicationNumber: "APP-2026-0009", fullName: "Suresh Yadav", mobileNumber: "+91 91000 20009", gender: "MALE" as const, appliedDesignation: "Security Guard", status: "APPROVED" as const, city: "Delhi", state: "Delhi", experienceYears: 7, highestQualification: "Graduate" },
  { applicationNumber: "APP-2026-0010", fullName: "Pallavi Joshi", mobileNumber: "+91 91000 20010", gender: "FEMALE" as const, appliedDesignation: "Security Officer", status: "UNDER_REVIEW" as const, city: "Nagpur", state: "Maharashtra", experienceYears: 2, highestQualification: "Post Graduate" },
];

async function seedApplications() {
  for (const application of APPLICATIONS) {
    await prisma.application.upsert({
      where: { applicationNumber: application.applicationNumber },
      create: {
        ...application,
        source: "MOBILE",
        address: `${application.city}, ${application.state}`,
        pinCode: "400001",
        submittedAt: new Date(
          Date.now() - Math.floor(Math.random() * 40) * 24 * 60 * 60 * 1000,
        ),
      },
      update: {},
    });
  }
}

async function seedContracts() {
  const clients = await prisma.client.findMany({ include: { locations: true } });
  const locations = await prisma.clientLocation.findMany();

  for (const client of clients) {
    const clientLocations = locations.filter((l) => l.clientId === client.id);
    for (const [index, location] of clientLocations.entries()) {
      const contractNumber = `CTR-${client.code}-${String(index + 1).padStart(3, "0")}`;
      const startDate = new Date();
      startDate.setUTCMonth(startDate.getUTCMonth() - 6);
      const endDate = new Date(startDate);
      endDate.setUTCFullYear(endDate.getUTCFullYear() + 1);

      await prisma.contract.upsert({
        where: { contractNumber },
        create: {
          contractNumber,
          clientId: client.id,
          locationId: location.id,
          title: `Security Services — ${location.name}`,
          serviceType: "UNARMED_GUARD",
          startDate,
          endDate,
          requiredGuards: location.requiredGuards,
          shiftsPerDay: 3,
          serviceRatePerGuard: 28500,
          billingFrequency: "MONTHLY",
          paymentTerms: "NET_30",
          status: "ACTIVE",
          renewalReminderDays: 45,
        },
        update: {},
      });

      await prisma.serviceRate.upsert({
        where: { id: `${contractNumber}-rate` },
        create: {
          id: `${contractNumber}-rate`,
          clientId: client.id,
          contractId: undefined,
          serviceType: "UNARMED_GUARD",
          rateType: "PER_GUARD_MONTHLY",
          label: `Per guard monthly — ${location.name}`,
          amount: 28500,
          effectiveFrom: startDate,
        },
        update: {},
      });
    }
  }
}

async function seedAssignments() {
  const assignments = await prisma.assignment.count();
  if (assignments > 0) return;

  const employees = await prisma.employee.findMany({
    where: { status: "ACTIVE" },
    orderBy: { employeeCode: "asc" },
  });
  const locations = await prisma.clientLocation.findMany({
    orderBy: { code: "asc" },
  });
  const contracts = await prisma.contract.findMany();
  const shifts = await prisma.shift.findMany({ orderBy: { code: "asc" } });
  const supervisors = employees.filter((e) => e.designation.includes("Supervisor"));

  const startDate = new Date();
  startDate.setUTCDate(startDate.getUTCDate() - 120);

  let index = 0;
  for (const location of locations) {
    const contract = contracts.find((c) => c.locationId === location.id);
    const supervisor = supervisors[index % Math.max(supervisors.length, 1)];

    const deployed = Math.min(location.requiredGuards, 6);
    for (let i = 0; i < deployed; i += 1) {
      const employee = employees[index % employees.length];
      if (!employee) break;
      const shift = shifts[index % shifts.length];
      await prisma.assignment.create({
        data: {
          employeeId: employee.id,
          clientId: location.clientId,
          locationId: location.id,
          contractId: contract?.id ?? null,
          designation: employee.designation,
          shiftId: shift?.id ?? null,
          startDate,
          status: "ACTIVE",
          supervisorId: supervisor?.id ?? null,
        },
      });
      index += 1;
    }
  }
}

async function seedAttendance() {
  const existing = await prisma.attendance.count();
  if (existing > 0) return;

  const assignments = await prisma.assignment.findMany({
    where: { status: "ACTIVE" },
    include: { shift: true },
  });

  const rows: Prisma.AttendanceCreateManyInput[] = [];
  const today = new Date();

  for (let dayOffset = 29; dayOffset >= 0; dayOffset -= 1) {
    const day = new Date(today);
    day.setUTCDate(day.getUTCDate() - dayOffset);
    const weekday = day.getUTCDay();

    for (const assignment of assignments) {
      const isWeeklyOff = weekday === 0;
      const isAbsent = !isWeeklyOff && Math.random() < 0.07;
      const isLeave = !isWeeklyOff && !isAbsent && Math.random() < 0.03;
      const isLate = !isWeeklyOff && !isAbsent && !isLeave && Math.random() < 0.12;

      const shift = assignment.shift;
      const startMinutes = shift ? toMinutes(shift.startTime) : 360;
      const checkIn = new Date(day);
      checkIn.setUTCHours(Math.floor(startMinutes / 60), startMinutes % 60, 0, 0);
      if (isLate) checkIn.setUTCMinutes(checkIn.getUTCMinutes() + 20 + Math.floor(Math.random() * 25));

      const checkOut = new Date(checkIn);
      checkOut.setUTCMinutes(checkOut.getUTCMinutes() + 8 * 60);

      const status = isWeeklyOff
        ? "WEEKLY_OFF"
        : isAbsent
          ? "ABSENT"
          : isLeave
            ? "ON_LEAVE"
            : isLate
              ? "LATE"
              : "PRESENT";

      rows.push({
        employeeId: assignment.employeeId,
        assignmentId: assignment.id,
        locationId: assignment.locationId,
        shiftId: assignment.shiftId,
        date: new Date(`${day.toISOString().slice(0, 10)}T00:00:00.000Z`),
        checkIn: isWeeklyOff || isAbsent || isLeave ? null : checkIn,
        checkOut: isWeeklyOff || isAbsent || isLeave ? null : checkOut,
        status,
        source: "GPS",
        workedMinutes: isWeeklyOff || isAbsent || isLeave ? null : 480,
        lateMinutes: isLate ? 20 : 0,
        withinGeofence: true,
        overtimeMinutes: 0,
      });
    }
  }

  await prisma.attendance.createMany({ data: rows, skipDuplicates: true });
}

function toMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

async function seedLeaveRequests() {
  const existing = await prisma.leaveRequest.count();
  if (existing > 0) return;

  const employees = await prisma.employee.findMany({
    where: { status: "ACTIVE" },
    take: 8,
  });
  const leaveTypes = await prisma.leaveType.findMany();

  const statuses = ["PENDING", "APPROVED", "REJECTED", "PENDING"] as const;
  let index = 0;

  for (const employee of employees) {
    const leaveType = leaveTypes[index % leaveTypes.length]!;
    const from = new Date();
    from.setUTCDate(from.getUTCDate() + index + 1);
    const to = new Date(from);
    to.setUTCDate(to.getUTCDate() + 1);

    await prisma.leaveRequest.create({
      data: {
        employeeId: employee.id,
        leaveTypeId: leaveType.id,
        fromDate: from,
        toDate: to,
        days: 2,
        reason: "Family commitment",
        isEmergency: index % 3 === 0,
        status: statuses[index % statuses.length]!,
      },
    });
    index += 1;
  }
}

async function seedPayroll() {
  const existing = await prisma.payroll.count();
  if (existing > 0) return;

  const employees = await prisma.employee.findMany({
    where: { status: "ACTIVE" },
  });
  const structures = await prisma.salaryStructure.findMany();
  const now = new Date();

  for (let monthOffset = 2; monthOffset >= 0; monthOffset -= 1) {
    const month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthOffset, 1),
    );

    for (const employee of employees) {
      const structure =
        structures.find((s) => s.employeeId === employee.id) ?? structures[0];
      if (!structure) continue;

      const basic = Number(structure.basic);
      const allowance = Number(structure.allowances);
      const lop = monthOffset === 0 ? 1 : 0;
      const gross = basic + allowance;
      const deduction = lop > 0 ? Math.round(gross * 0.033) : 0;

      await prisma.payroll.create({
        data: {
          employeeId: employee.id,
          month,
          periodStart: month,
          periodEnd: new Date(
            Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0),
          ),
          workingDays: 26,
          presentDays: 24,
          absentDays: 1,
          leaveDays: 1,
          paidLeaveDays: 1,
          lopDays: lop,
          overtimeHours: 6,
          basicAmount: basic,
          allowanceAmount: allowance,
          overtimeAmount: 720,
          bonusAmount: monthOffset === 0 ? 1500 : 0,
          deductionAmount: deduction,
          advanceDeduction: 0,
          netPay: gross + 720 - deduction,
          status: monthOffset === 0 ? "PROCESSED" : "APPROVED",
          processedAt: new Date(month.getTime() + 5 * 24 * 60 * 60 * 1000),
          items: {
            create: [
              { type: "EARNING", code: "BASIC", label: "Basic salary", amount: basic },
              { type: "EARNING", code: "ALLOWANCE", label: "Allowances", amount: allowance },
              { type: "EARNING", code: "OVERTIME", label: "Overtime", amount: 720 },
              { type: "DEDUCTION", code: "PF", label: "Provident fund", amount: deduction },
            ],
          },
        },
      });
    }
  }
}

async function seedBilling() {
  const existing = await prisma.invoice.count();
  if (existing > 0) return;

  const clients = await prisma.client.findMany();
  const contracts = await prisma.contract.findMany();
  const now = new Date();

  let invoiceCounter = 1;
  for (let monthOffset = 2; monthOffset >= 0; monthOffset -= 1) {
    const month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthOffset, 1),
    );
    const periodStart = month;
    const periodEnd = new Date(
      Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0),
    );

    for (const client of clients) {
      const contract = contracts.find((c) => c.clientId === client.id);
      const guardCount = await prisma.assignment.count({
        where: { clientId: client.id, status: "ACTIVE" },
      });
      const rate = Number(contract?.serviceRatePerGuard ?? 28500);
      const subtotal = guardCount * rate;
      const tax = Math.round(subtotal * 0.18);
      const total = subtotal + tax;
      const issueDate = new Date(periodEnd);
      const dueDate = new Date(periodEnd);
      dueDate.setUTCDate(dueDate.getUTCDate() + 30);

      const invoiceNumber = `INV-${now.getUTCFullYear()}-${String(invoiceCounter).padStart(4, "0")}`;
      invoiceCounter += 1;

      const paid = monthOffset === 0 ? 0 : total;
      const status =
        paid >= total ? "PAID" : paid > 0 ? "PARTIALLY_PAID" : monthOffset === 0 ? "ISSUED" : "OVERDUE";

      const invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          clientId: client.id,
          contractId: contract?.id ?? null,
          periodStart,
          periodEnd,
          issueDate,
          dueDate,
          subtotal,
          taxPercent: 18,
          taxAmount: tax,
          discountAmount: 0,
          totalAmount: total,
          paidAmount: paid,
          status,
          items: {
            create: [
              {
                description: `Guarding services — ${guardCount} guards`,
                serviceType: "UNARMED_GUARD",
                rateType: "PER_GUARD_MONTHLY",
                quantity: guardCount,
                rate,
                amount: subtotal,
              },
            ],
          },
        },
      });

      if (paid > 0) {
        await prisma.payment.create({
          data: {
            receiptNumber: `RCP-${invoiceNumber}`,
            invoiceId: invoice.id,
            clientId: client.id,
            amount: paid,
            paymentDate: dueDate,
            method: "BANK_TRANSFER",
            reference: `NEFT/${invoiceNumber}`,
            status: "PAID",
          },
        });
      }
    }
  }
}

async function seedIncidents() {
  const existing = await prisma.incident.count();
  if (existing > 0) return;

  const clients = await prisma.client.findMany();
  const locations = await prisma.clientLocation.findMany();
  const employees = await prisma.employee.findMany({ take: 6 });

  const incidents = [
    { title: "Visitor tailgating at main gate", severity: "MEDIUM" as const, status: "OPEN" as const },
    { title: "Fire alarm panel tampered", severity: "HIGH" as const, status: "UNDER_INVESTIGATION" as const },
    { title: "Guard found without ID card", severity: "LOW" as const, status: "RESOLVED" as const },
    { title: "Package theft reported at warehouse bay", severity: "CRITICAL" as const, status: "ESCALATED" as const },
  ];

  for (const [index, incident] of incidents.entries()) {
    const location = locations[index % locations.length]!;
    const client = clients.find((c) => c.id === location.clientId)!;
    await prisma.incident.create({
      data: {
        referenceNumber: `INC-${new Date().getUTCFullYear()}-${String(index + 1).padStart(4, "0")}`,
        clientId: client.id,
        locationId: location.id,
        title: incident.title,
        description: `${incident.title}. Reported by the site supervisor during the shift handover and logged for investigation.`,
        severity: incident.severity,
        status: incident.status,
        occurredAt: new Date(Date.now() - index * 3 * 24 * 60 * 60 * 1000),
        people: {
          create: employees.slice(0, 2).map((employee, i) => ({
            employeeId: employee.id,
            role: i === 0 ? "INVESTIGATED" : "WITNESS",
          })),
        },
      },
    });
  }

  await prisma.complaint.create({
    data: {
      referenceNumber: "CMP-2026-0001",
      clientId: clients[0]!.id,
      locationId: locations[0]!.id,
      category: "SERVICE_QUALITY",
      complainantName: "Anita Desai",
      complainantContact: "+91 98200 11223",
      description: "Patrol frequency during the night shift was below the contracted two-hour intervals.",
      status: "IN_PROGRESS",
    },
  });
}

async function seedAnnouncements() {
  const existing = await prisma.announcement.count();
  if (existing > 0) return;

  await prisma.announcement.create({
    data: {
      title: "Revised night shift handover procedure",
      body: "From the first of next month, all night shift handovers must be recorded in the duty register with supervisor countersignature.",
      audience: "ALL",
      priority: "HIGH",
      publishedAt: new Date(),
    },
  });

  await prisma.announcement.create({
    data: {
      title: "New uniform policy",
      body: "New security personnel will receive two additional uniform sets during the first week of joining.",
      audience: "ALL",
      priority: "NORMAL",
      publishedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
    },
  });
}

async function main() {
  await seedRbac(prisma);
  await seedCompany();
  await seedShifts();
  await seedLeaveTypes();
  await seedClients();
  await seedEmployees();
  await seedApplications();
  await seedContracts();
  await seedAssignments();
  await seedAttendance();
  await seedLeaveRequests();
  await seedPayroll();
  await seedBilling();
  await seedIncidents();
  await seedAnnouncements();

  const counts = {
    permissions: await prisma.permission.count(),
    roles: await prisma.role.count(),
    clients: await prisma.client.count(),
    locations: await prisma.clientLocation.count(),
    employees: await prisma.employee.count(),
    applications: await prisma.application.count(),
    contracts: await prisma.contract.count(),
    assignments: await prisma.assignment.count(),
    attendance: await prisma.attendance.count(),
    payroll: await prisma.payroll.count(),
    invoices: await prisma.invoice.count(),
    incidents: await prisma.incident.count(),
  };

  console.log("Seed complete:", counts);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
