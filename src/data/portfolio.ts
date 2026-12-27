export interface SkillCluster {
  id: "languages" | "frameworks" | "devops" | "core";
  oreName: string;
  title: string;
  color: string;
  accentHex: string;
  skills: string[];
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
}

export interface ExperienceItem {
  id: string;
  period: string;
  company: string;
  role: string;
  title: string;
  description: string;
}

export interface EducationItem {
  id: string;
  period: string;
  institution: string;
  description: string;
  logo: string;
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
}

export const PORTFOLIO = {
  fullName: "Kakarla Venkata Rama Sai Pavan Shanmukh",
  shortName: "K V R Sai Pavan Shanmukh",
  badge: "Ready for SDE / Full Stack Dev / Backend Dev",
  portrait: "portrait.jpg",
  resumePdf: "resume.pdf",
  about: {
    heading: "Engineer with design taste and backend depth.",
    text: "I am a B.Tech student in Computer Science and Information Technology at KLEF Deemed to be University, Vijayawada, maintaining a 9.51 CGPA. I specialize in developing full-stack apps and secure real-time systems. My experience ranges from hands-on network design during my Cisco Networking Academy internship to developing full-stack React, Spring Boot, and Node.js solutions at AICTE. I am deeply passionate about building scalable, secure backend architectures, automated CI/CD pipelines, and resolving complex algorithmic problems.",
    details: [
      { label: "Education", value: "B.Tech CS & IT" },
      { label: "University", value: "KLEF Deemed University" },
      { label: "Academic Record", value: "9.51 CGPA" },
      { label: "Location", value: "Vijayawada, AP, India" },
      { label: "Target Roles", value: "SDE / Full Stack Dev / Analyst / Backend Dev" },
    ],
  },
  skillClusters: [
    {
      id: "languages",
      oreName: "Cobalt",
      title: "Languages",
      color: "#0284c7",
      accentHex: "#38bdf8",
      skills: ["Java", "Python", "JavaScript (ES6+)"],
    },
    {
      id: "frameworks",
      oreName: "Copper",
      title: "Frameworks and Libraries",
      color: "#d97706",
      accentHex: "#f59e0b",
      skills: ["React.js", "Spring Boot", "Node.js"],
    },
    {
      id: "devops",
      oreName: "Uranium",
      title: "Tools and DevOps",
      color: "#65a30d",
      accentHex: "#a3e635",
      skills: ["CI/CD Pipelines", "Docker & Kubernetes", "MySQL & PostgreSQL"],
    },
    {
      id: "core",
      oreName: "Iron",
      title: "Core CS",
      color: "#64748b",
      accentHex: "#cbd5e1",
      skills: ["DSA", "Computer Networks", "Linux Systems"],
    },
  ] as SkillCluster[],
  projects: [
    {
      id: "ledger-abm",
      number: "01",
      title: "Agent-Based Modelling of Distributed Ledger Participant Behaviour",
      shortTitle: "Distributed Ledger ABM",
      description:
        "This zero-cost Capstone 1 project is a 13-phase, 214-file agent-based network simulation built to evaluate adversarial blockchain node behaviors and validate mathematical derivations without hardware. You engineered both the backend engine and interactive frontend—featuring real-time telemetry, experiment comparison runners, and a Gini coefficient calculator—to execute 6 research experiments across latency, packet loss, partitions, Byzantine attacks, and transaction loads. The system implements 6 consensus and fork-choice algorithms (PoW, PoS, DPoS, PoA, PoL, and LMD-GHOST) to analyze inter-node coordination and malicious resistance.",
      tags: ["Java + Spring Boot", "React + Vite", "React.js", "MySQL", "Docker", "WebSockets", "RabbitMQ", "Python"],
      githubUrl: "https://github.com/KVRPavanShanmukh/CP1-2",
      liveUrl: "https://cp-1-2-ten.vercel.app/",
      liveLabel: "Live Demo",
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
    },
    {
      id: "my-khata",
      number: "03",
      title: "My Khata - Ledger System",
      shortTitle: "My Khata - Ledger System",
      description:
        "Contributed to developing a secure, full-stack banking platform supporting real-time transactions, multi-factor authentication, and transparent financial tracking. Managed AWS cloud integration and Docker-based containerization, supporting scalable deployment, reliable application delivery, and secure financial operations.",
      tags: ["React.js", "Spring Boot", "Docker", "Kubernetes", "CI/CD", "AWS Cloud", "Jenkins"],
      githubUrl: "https://github.com/KVRPavanShanmukh/My-Khata--Ledger-System",
    },
    {
      id: "lexitree",
      number: "04",
      title: "LexiTree - AVL Word Counter",
      shortTitle: "LexiTree - AVL Word Counter",
      description:
        "Independently designed and developed an AVL Tree-based text analysis application to perform efficient word frequency analysis on large datasets with O(log n) search and update operations. Optimized data processing through self-balancing tree operations, improving computational efficiency and enabling faster analysis of large text collections.",
      tags: ["React.js", "Git", "GitHub", "Azure", "Data Structures"],
      githubUrl: "https://github.com/KVRPavanShanmukh/LexiTree",
      liveUrl: "https://ashy-coast-04207fa00.4.azurestaticapps.net/",
      liveLabel: "Live Here",
    },
    {
      id: "rythu-mitra",
      number: "05",
      title: "Rythu Mitra",
      shortTitle: "Rythu Mitra",
      description:
        "This Scaler Hackathon project is a full-stack multilingual voice assistant built to deliver accessible agricultural advisory for farmers. You engineered the containerized Node.js/PostgreSQL backend and React/Vite frontend—featuring PIN authentication, crop diversification, and anomaly detection engines—to support voice-first farm management. The system integrates a multi-provider TTS pipeline (Sarvam, Google TTS, and Edge) with custom intent classification and regional Telugu slang utilities for reliable vernacular guidance. (Still few updates will be made soon)",
      tags: ["Supabase", "PostgreSQL", "Multilingual Speech Recognition", "Docker", "Vercel", "Node.js"],
      githubUrl: "https://github.com/KVRPavanShanmukh/Rythu-Mitra-Scaler-Hackhathon",
      liveUrl: "https://rythu-mitra-scaler-hackhathon.vercel.app/",
      liveLabel: "Live Demo",
    },
  ] as ProjectItem[],
  experiences: [
    {
      id: "meshasec",
      period: "May 2026 - July 2026",
      company: "MeshaSec Technologies Pvt Ltd.",
      role: "Cybersecurity Research & AI Intern",
      title: "MeshaSec Technologies Pvt Ltd. - Cybersecurity Research & AI Intern",
      description:
        "Gained hands-on experience in web application security and backend development by performing vulnerability assessments using DAST tools, solving 10+ security lab machines, and developing/testing REST APIs using Node.js, Express.js, and Postman.",
    },
    {
      id: "cisco",
      period: "May 2024 - Jul 2024",
      company: "Cisco Networking Academy",
      role: "Virtual Internship",
      title: "Cisco Networking Academy - Virtual Internship",
      description:
        "Hands-on networking experience with Cisco Packet Tracer. Designed and simulated network topologies; implemented and tested routing algorithms for optimized performance.",
    },
  ] as ExperienceItem[],
  education: [
    {
      id: "klu",
      period: "Aug 2023 - Present (Expected, APR 2027)",
      institution: "K L University",
      description:
        "Bachelor of Technology (B.Tech) in Computer Science and Information Technology. Currently in an academic CGPA of 9.51.",
      logo: "https://www.google.com/s2/favicons?domain=kluniversity.in&sz=128",
    },
    {
      id: "narayana",
      period: "Aug 2021 - Jul 2023",
      institution: "Narayana Educational Institutions",
      description:
        "Intermediate Education (Andhra Pradesh Board of Intermediate Education). Scored 9.31 CGPA. I am from MPC Background.",
      logo: "narayana.jpg",
    },
    {
      id: "nalanda",
      period: "Jul 2020 - May 2021",
      institution: "Nalanda Vidya Niketan",
      description:
        "10th Grade (Central Board of Secondary Education - CBSE). Scored 8.18 CGPA. I have done my schooling here.",
      logo: "nvn.jpg",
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
    },
    {
      id: "linkedin",
      platform: "LinkedIn",
      username: "pavan-shanmukh-kakarla",
      url: "https://www.linkedin.com/in/sai-pavan-shanmukh-kakarla/",
    },
    {
      id: "leetcode",
      platform: "LeetCode",
      username: "PavanShanmukhKakarla",
      url: "https://leetcode.com/u/PavanShanmukhKakarla/",
    },
    {
      id: "codechef",
      platform: "CodeChef",
      username: "kakarla_pavan1",
      url: "https://www.codechef.com/users/kakarla_pavan1",
    },
    {
      id: "codeforces",
      platform: "Codeforces",
      username: "2300090201",
      url: "https://codeforces.com/profile/2300090201",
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
} as const;
