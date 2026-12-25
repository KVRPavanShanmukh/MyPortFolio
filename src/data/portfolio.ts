export interface StatItem {
  value: string;
  label: string;
}

export interface AboutDetail {
  label: string;
  value: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: "languages" | "frameworks" | "devops" | "core";
  /** Only project IDs directly supported by tags or descriptions in index.html */
  relatedProjectIds: string[];
  supportNote?: string;
}

export interface SkillCluster {
  id: "languages" | "frameworks" | "devops" | "core";
  title: string;
  color: string;
  accentHex: string;
  skills: SkillItem[];
}

export interface ProjectItem {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  tags: string[];
  githubUrl: string;
  liveUrl?: string;
  liveLabel?: string;
  featured?: boolean;
  landmarkName: string;
  demoType: "consensus" | "selectshans" | "khata" | "lexitree" | "rythumitra";
  inRadiationZone?: boolean;
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  company: string;
  description: string;
  stationOrder: number;
}

export interface EducationItem {
  id: string;
  period: string;
  institution: string;
  degree: string;
  description: string;
  logo: string;
  classroomOrder: number;
}

export interface CredentialItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  logo: string;
  isPhoto?: boolean;
  verifyUrl?: string;
  quote?: string;
}

export interface ProfileItem {
  id: string;
  platform: string;
  username: string;
  url: string;
  color: string;
}

export const PORTFOLIO = {
  brandLogo: {
    first: "PAVAN",
    last: "SHANMUKH",
  },
  fullName: "Kakarla Venkata Rama Sai Pavan Shanmukh",
  shortName: "K V R Sai Pavan Shanmukh",
  badge: "Ready for SDE / Full Stack Dev / Backend Dev",
  headline: "I build secure, scalable digital systems.",
  bio: "I’m K V R Sai Pavan Shanmukh, Motivated B.Tech CSIT student specializing in Distributed Ledger Analytics, with skills in building secure, scalable applications and real-time systems. Passionate about problem-solving, innovation, and developing efficient software solutions.",
  portrait: "portrait.jpg",
  resumePdf: "resume.pdf",
  orbitTags: ["React.js", "Spring Boot", "Java Dev", "Full Stack Dev", "MySQL", "REST API", "Docker"],
  stats: [
    { value: "3+", label: "Major Projects" },
    { value: "15+", label: "Technologies & Tools" },
    { value: "2023 - Pres.", label: "B.Tech Journey" },
    { value: "9.51", label: "Academic CGPA" },
  ] as StatItem[],
  about: {
    label: "About Myself",
    heading: "Engineer with design taste and backend depth.",
    text: "I am a B.Tech student in Computer Science and Information Technology at KLEF Deemed to be University, Vijayawada, maintaining a 9.51 CGPA. I specialize in developing full-stack apps and secure real-time systems. My experience ranges from hands-on network design during my Cisco Networking Academy internship to developing full-stack React, Spring Boot, and Node.js solutions at AICTE. I am deeply passionate about building scalable, secure backend architectures, automated CI/CD pipelines, and resolving complex algorithmic problems.",
    details: [
      { label: "Education", value: "B.Tech CS & IT" },
      { label: "University", value: "KLEF Deemed University" },
      { label: "Academic Record", value: "9.51 CGPA" },
      { label: "Location", value: "Vijayawada, AP, India" },
      { label: "Target Roles", value: "SDE / Full Stack Dev / Analyst / Backend Dev" },
    ] as AboutDetail[],
  },
  skillClusters: [
    {
      id: "languages",
      title: "Languages",
      color: "#0284c7",
      accentHex: "#38bdf8",
      skills: [
        {
          id: "java",
          name: "Java",
          category: "languages",
          relatedProjectIds: ["ledger-abm"],
        },
        {
          id: "python",
          name: "Python",
          category: "languages",
          relatedProjectIds: ["ledger-abm", "selectshans"],
        },
        {
          id: "javascript",
          name: "JavaScript (ES6+)",
          category: "languages",
          relatedProjectIds: [],
          supportNote: "Core language across React.js and Node.js builds (not explicitly tagged by name in project cards).",
        },
      ],
    },
    {
      id: "frameworks",
      title: "Frameworks & Libraries",
      color: "#2563eb",
      accentHex: "#60a5fa",
      skills: [
        {
          id: "react",
          name: "React.js",
          category: "frameworks",
          relatedProjectIds: ["ledger-abm", "selectshans", "my-khata", "lexitree", "rythu-mitra"],
        },
        {
          id: "spring-boot",
          name: "Spring Boot",
          category: "frameworks",
          relatedProjectIds: ["ledger-abm", "my-khata"],
        },
        {
          id: "node",
          name: "Node.js",
          category: "frameworks",
          relatedProjectIds: ["rythu-mitra"],
        },
      ],
    },
    {
      id: "devops",
      title: "Tools & DevOps",
      color: "#e11d48",
      accentHex: "#fb7185",
      skills: [
        {
          id: "cicd",
          name: "CI/CD Pipelines",
          category: "devops",
          relatedProjectIds: ["my-khata"],
        },
        {
          id: "docker-k8s",
          name: "Docker & Kubernetes",
          category: "devops",
          relatedProjectIds: ["ledger-abm", "my-khata", "rythu-mitra"],
        },
        {
          id: "mysql-postgres",
          name: "MySQL & PostgreSQL",
          category: "devops",
          relatedProjectIds: ["ledger-abm", "selectshans", "rythu-mitra"],
        },
      ],
    },
    {
      id: "core",
      title: "Core CS",
      color: "#d97706",
      accentHex: "#fbbf24",
      skills: [
        {
          id: "dsa",
          name: "DSA",
          category: "core",
          relatedProjectIds: ["lexitree"],
        },
        {
          id: "networks",
          name: "Computer Networks",
          category: "core",
          relatedProjectIds: ["ledger-abm", "selectshans"],
        },
        {
          id: "linux",
          name: "Linux Systems",
          category: "core",
          relatedProjectIds: [],
          supportNote: "Foundational systems skill listed in Tech Stack.",
        },
      ],
    },
  ] as SkillCluster[],
  projects: [
    {
      id: "ledger-abm",
      number: "01",
      title: "Agent-Based Modelling of Distributed Ledger Participant Behaviour",
      shortTitle: "Distributed Ledger ABM",
      description:
        "This zero-cost Capstone 1 project is a 13-phase, 214-file agent-based network simulation built to evaluate adversarial blockchain node behaviors and validate mathematical derivations without hardware. I engineered both the backend engine and interactive frontend—featuring real-time telemetry, experiment comparison runners, and a Gini coefficient calculator—to execute 6 research experiments across latency, packet loss, partitions, Byzantine attacks, and transaction loads. The system implements 6 consensus and fork-choice algorithms (PoW, PoS, DPoS, PoA, PoL, and LMD-GHOST) to analyze inter-node coordination and malicious resistance.",
      tags: ["Java + Spring Boot", "React + Vite", "React.js", "MySQL", "Docker", "WebSockets", "RabbitMQ", "Python"],
      githubUrl: "https://github.com/KVRPavanShanmukh/CP1-2",
      liveUrl: "https://cp-1-2-ten.vercel.app/",
      liveLabel: "Live Demo",
      landmarkName: "Salvaged Radio Masts",
      demoType: "consensus",
    },
    {
      id: "selectshans",
      number: "02",
      title: "SelectShans - RDT",
      shortTitle: "SelectShans - RDT",
      description:
        "Developed a full-stack, real-time ransomware detection system to monitor suspicious file activities, achieving 80% detection and prevention effectiveness across tested attack scenarios. Implemented automated threat monitoring, real-time alerts, secure activity logging, forensic reporting, and data-loss protection.",
      tags: ["Python", "Flask", "React.js", "MySQL", "Network Security"],
      githubUrl: "https://github.com/KVRPavanShanmukh/SelectShans-Ransomware-Pre-Encryption-Detection-System",
      liveUrl: "https://select-shans-ransomware-pre-encrypt.vercel.app/",
      liveLabel: "Live Demo",
      landmarkName: "Radiation Container Bunker",
      demoType: "selectshans",
      inRadiationZone: true,
    },
    {
      id: "my-khata",
      number: "03",
      title: "My Khata - Ledger System",
      shortTitle: "My Khata",
      description:
        "Contributed to developing a secure, full-stack banking platform supporting real-time transactions, multi-factor authentication, and transparent financial tracking. Managed AWS cloud integration and Docker-based containerization, supporting scalable deployment, reliable application delivery, and secure financial operations.",
      tags: ["React.js", "Spring Boot", "Docker", "Kubernetes", "CI/CD", "AWS Cloud", "Jenkins"],
      githubUrl: "https://github.com/KVRPavanShanmukh/My-Khata--Ledger-System",
      featured: true,
      landmarkName: "Fortified Trader Stall",
      demoType: "khata",
    },
    {
      id: "lexitree",
      number: "04",
      title: "LexiTree - AVL Word Counter",
      shortTitle: "LexiTree",
      description:
        "Independently designed and developed an AVL Tree-based text analysis application to perform efficient word frequency analysis on large datasets with O(log n) search and update operations. Optimized data processing through self-balancing tree operations, improving computational efficiency and enabling faster analysis of large text collections.",
      tags: ["React.js", "Git", "GitHub", "Azure", "Data Structures"],
      githubUrl: "https://github.com/KVRPavanShanmukh/LexiTree",
      liveUrl: "https://ashy-coast-04207fa00.4.azurestaticapps.net/",
      liveLabel: "Live Here",
      landmarkName: "Regrowing AVL Tree",
      demoType: "lexitree",
    },
    {
      id: "rythu-mitra",
      number: "05",
      title: "Rythu Mitra",
      shortTitle: "Rythu Mitra",
      description:
        "This Scaler Hackathon project is a full-stack multilingual voice assistant built to deliver accessible agricultural advisory for farmers. I engineered the containerized Node.js/PostgreSQL backend and React/Vite frontend—featuring PIN authentication, crop diversification, and anomaly detection engines—to support voice-first farm management. The system integrates a multi-provider TTS pipeline (Sarvam, Google TTS, and Edge) with custom intent classification and regional Telugu slang utilities for reliable vernacular guidance. (Still few updates will be made soon)",
      tags: ["Supabase", "PostgreSQL", "Multilingual Speech Recognition", "Docker", "Vercel", "Node.js"],
      githubUrl: "https://github.com/KVRPavanShanmukh/Rythu-Mitra-Scaler-Hackhathon",
      liveUrl: "https://rythu-mitra-scaler-hackhathon.vercel.app/",
      liveLabel: "Live Demo",
      landmarkName: "Windmill Farm Plot",
      demoType: "rythumitra",
    },
  ] as ProjectItem[],
  experiences: [
    {
      id: "cisco",
      period: "May 2024 - Jul 2024",
      company: "Cisco Networking Academy",
      role: "Cisco Networking Academy - Virtual Internship",
      description:
        "Hands-on networking experience with Cisco Packet Tracer. Designed and simulated network topologies; implemented and tested routing algorithms for optimized performance.",
      stationOrder: 1,
    },
    {
      id: "meshasec",
      period: "May 2026 - July 2026",
      company: "MeshaSec Technologies Pvt Ltd.",
      role: "MeshaSec Technologies Pvt Ltd. - Cybersecurity Research & AI Intern",
      description:
        "Gained hands-on experience in web application security and backend development by performing vulnerability assessments using DAST tools, solving 10+ security lab machines, and developing/testing REST APIs using Node.js, Express.js, and Postman.",
      stationOrder: 2,
    },
  ] as ExperienceItem[],
  education: [
    {
      id: "nalanda",
      period: "Jul 2020 - May 2021",
      institution: "Nalanda Vidya Niketan",
      degree: "10th Grade (Central Board of Secondary Education - CBSE)",
      description: "10th Grade (Central Board of Secondary Education - CBSE). Scored 8.18 CGPA. I have done my schooling here.",
      logo: "nvn.jpg",
      classroomOrder: 1,
    },
    {
      id: "narayana",
      period: "Aug 2021 - Jul 2023",
      institution: "Narayana Educational Institutions",
      degree: "Intermediate Education (AP BIE)",
      description: "Intermediate Education (Andhra Pradesh Board of Intermediate Education). Scored 9.31 CGPA. I am from MPC Background.",
      logo: "narayana.jpg",
      classroomOrder: 2,
    },
    {
      id: "klu",
      period: "Aug 2023 - Present (Expected, APR 2027)",
      institution: "K L University",
      degree: "B.Tech in Computer Science and Information Technology",
      description: "Bachelor of Technology (B.Tech) in Computer Science and Information Technology. Currently in an academic CGPA of 9.51.",
      logo: "https://www.google.com/s2/favicons?domain=kluniversity.in&sz=128",
      classroomOrder: 3,
    },
  ] as EducationItem[],
  credentials: [
    {
      id: "github-foundations",
      badge: "Oct 8, 2026",
      title: "GitHub Foundations",
      description:
        "Completed the GitHub Foundations certification, demonstrating knowledge of GitHub products, collaboration workflows, repositories, and development best practices.",
      logo: "github-logo.svg",
      verifyUrl:
        "https://learn.microsoft.com/api/credentials/share/en-in/KAKARLAVENKATARAMASAIPAVANSHANMUKH-7352/B2BFA39AAB236C4F?sharingId=1DDEB44BBAB619CB",
    },
    {
      id: "aws-dva",
      badge: "July 2026 - July 2029",
      title: "AWS Certified Developer Associate",
      description:
        "Completed AWS DVA-C02 (Developer – Associate), gaining hands-on understanding of developing, deploying, and debugging applications on AWS. Covered core services such as Lambda, API Gateway, DynamoDB, S3, IAM, and CI/CD, with a focus on serverless and cloud-native development.",
      logo: "aws-logo.svg",
      verifyUrl: "https://www.credly.com/badges/bfebf169-02ce-41d8-99b7-a63577aee163/public_url",
    },
    {
      id: "linguaskill",
      badge: "Achievement",
      title: "Linguaskill English Certification",
      description:
        "Completed the Cambridge Linguaskill English assessment, demonstrating certified English language proficiency.",
      logo: "https://www.cambridgeenglish.org/Images/Linguaskill_Logo_web_landing%20page.jpg",
      isPhoto: true,
      verifyUrl: "https://drive.google.com/file/d/1Uxqv7JC86RYG_F21EkY-VxoZeshJWAPv/view",
    },
    {
      id: "leetcode-streak",
      badge: "Achievement",
      title: "100 and 200 Days of LeetCoding",
      description:
        "Completed the 200 Days of LeetCoding challenge in 2026, building consistency through daily algorithm and data structure practice.",
      quote: '"Consistency is KEY, but your hand shouldn\'t shiver to hold that KEY..."',
      logo: "https://cdn.simpleicons.org/leetcode/FFA116",
      verifyUrl: "https://leetcode.com/u/PavanShanmukhKakarla/",
    },
    {
      id: "azure-fundamentals",
      badge: "Mar 2026",
      title: "Microsoft Certified Azure Fundamentals",
      description: "Acquired basic knowledge of cloud services and how they are provided via Microsoft Azure.",
      logo: "azure-logo.svg",
      verifyUrl: "https://www.credly.com/badges/06ba9da6-cef7-4ae1-8164-5284d0eeb151/public_url",
    },
    {
      id: "antenna-research",
      badge: "Dec 2024 - Mar 2025",
      title: "Optimized Antenna Design for WBAN Applications (Research)",
      description:
        "Researched and contributed to the design and optimization of a low-profile, flexible, and conformal antenna for WBAN applications. Evaluated antenna performance at 2.45 GHz through electromagnetic simulations, focusing on radiation efficiency, bending resilience, and SAR. Achieved a peak gain of 2.1 dBi at 2.45 GHz and 3.4 dBi at 5.8 GHz, with SAR values maintained below FCC safety limits, supporting safe wearable communication.",
      logo: "antenna-design.png",
      isPhoto: true,
    },
  ] as CredentialItem[],
  profiles: [
    {
      id: "github",
      platform: "GitHub",
      username: "KVRPavanShanmukh",
      url: "https://github.com/KVRPavanShanmukh",
      color: "#0f172a",
    },
    {
      id: "linkedin",
      platform: "LinkedIn",
      username: "pavan-shanmukh-kakarla",
      url: "https://www.linkedin.com/in/sai-pavan-shanmukh-kakarla/",
      color: "#0077b5",
    },
    {
      id: "leetcode",
      platform: "LeetCode",
      username: "PavanShanmukhKakarla",
      url: "https://leetcode.com/u/PavanShanmukhKakarla/",
      color: "#ffa116",
    },
    {
      id: "codechef",
      platform: "CodeChef",
      username: "kakarla_pavan1",
      url: "https://www.codechef.com/users/kakarla_pavan1",
      color: "#d09b69",
    },
    {
      id: "codeforces",
      platform: "Codeforces",
      username: "2300090201",
      url: "https://codeforces.com/profile/2300090201",
      color: "#318cbd",
    },
  ] as ProfileItem[],
  contact: {
    heading: "Let’s build something extraordinary.",
    subtitle: "Feel free to reach out via my contact details below.",
    email: "pavanshanmukhkakarla@gmail.com",
    location: "Vijayawada, Andhra Pradesh, India",
    web3FormsAccessKey: "04a39b1e-1ead-4743-ad85-949352a4d9e9",
    submitLabel: "Hola Mr.Developer !",
  },
  footer: "© 2026 Kakarla Sai Pavan Shanmukh's Portfolio. Built with precision.",
} as const;
