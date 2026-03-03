import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(__dirname, '../../.env') });

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;

  const dataSource = new DataSource({
    type: 'postgres',
    ...(databaseUrl
      ? { url: databaseUrl, ssl: { rejectUnauthorized: false } }
      : {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432'),
          username: process.env.DB_USERNAME || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          database: process.env.DB_DATABASE || 'edusphere',
        }),
    synchronize: false,
    logging: false,
  });

  await dataSource.initialize();
  console.log('📦 Database connected. Seeding...\n');

  // ─── Tenant ───────────────────────────────────────────────
  const existingTenant = await dataSource.query(
    `SELECT id FROM tenants WHERE subdomain = 'demo' LIMIT 1`,
  );

  let tenantId: string;

  if (existingTenant.length > 0) {
    tenantId = existingTenant[0].id;
    console.log('✅ Tenant already exists: ' + tenantId);
  } else {
    tenantId = uuidv4();
    await dataSource.query(
      `INSERT INTO tenants (id, name, subdomain, status, "subscriptionPlan", "maxUsers", "maxCourses", "maxStorageBytes",
        "brandingConfig", "featureFlags")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        tenantId,
        'EduSphere Demo',
        'demo',
        'active',
        'enterprise',
        10000,
        500,
        10737418240,
        JSON.stringify({
          primaryColor: '#4F46E5',
          secondaryColor: '#7C3AED',
          logoUrl: '/assets/logo.svg',
          faviconUrl: '/assets/favicon.ico',
        }),
        JSON.stringify({
          aiRecommendations: true,
          gamification: true,
          certificates: true,
          compliance: true,
        }),
      ],
    );
    console.log('✅ Tenant created: ' + tenantId);
  }

  // ─── Users ────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const instructorPassword = await bcrypt.hash('Instructor@123', 12);
  const studentPassword = await bcrypt.hash('Student@123', 12);

  const adminId = uuidv4();
  const instructorId = uuidv4();
  const studentId = uuidv4();

  const users = [
    {
      id: adminId,
      username: 'admin',
      email: 'admin@edusphere.ai',
      password: adminPassword,
      firstName: 'System',
      lastName: 'Admin',
      role: 'admin',
    },
    {
      id: instructorId,
      username: 'instructor',
      email: 'instructor@edusphere.ai',
      password: instructorPassword,
      firstName: 'Jane',
      lastName: 'Smith',
      role: 'instructor',
    },
    {
      id: studentId,
      username: 'student',
      email: 'student@edusphere.ai',
      password: studentPassword,
      firstName: 'John',
      lastName: 'Doe',
      role: 'student',
    },
  ];

  for (const u of users) {
    // Check if user already exists
    const existing = await dataSource.query(
      `SELECT id FROM users WHERE email = $1 AND "tenantId" = $2 LIMIT 1`,
      [u.email, tenantId],
    );

    if (existing.length > 0) {
      // Update password in case it changed
      await dataSource.query(
        `UPDATE users SET password = $1 WHERE id = $2`,
        [u.password, existing[0].id],
      );
      // Use existing IDs for relations below
      if (u.role === 'admin') Object.assign(u, { id: existing[0].id });
      if (u.role === 'instructor') Object.assign(u, { id: existing[0].id });
      if (u.role === 'student') Object.assign(u, { id: existing[0].id });
      console.log(`✅ User ${u.email} already exists – password updated`);
    } else {
      await dataSource.query(
        `INSERT INTO users (id, username, email, password, "firstName", "lastName", role, "tenantId", "isActive", "isEmailVerified", "loginCount")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true,true,0)`,
        [u.id, u.username, u.email, u.password, u.firstName, u.lastName, u.role, tenantId],
      );
      console.log(`✅ Created user: ${u.email} (${u.role})`);
    }
  }

  // ─── Courses ──────────────────────────────────────────────
  const finalInstructorId = users.find((u) => u.role === 'instructor')!.id;
  const finalStudentId = users.find((u) => u.role === 'student')!.id;

  const courses = [
    {
      id: uuidv4(),
      title: 'Introduction to Web Development',
      description: 'Learn the fundamentals of HTML, CSS, and JavaScript to build modern websites.',
      shortDescription: 'Master the basics of modern web development.',
      category: 'Web Development',
      difficulty: 'beginner',
      tags: 'html,css,javascript,web',
      price: 0,
      learningObjectives: 'Understand HTML document structure,Style pages with CSS and Flexbox,Write interactive JavaScript,Build a complete portfolio website',
    },
    {
      id: uuidv4(),
      title: 'Data Science with Python',
      description: 'Comprehensive data science course covering Python, Pandas, NumPy, and Machine Learning basics.',
      shortDescription: 'From Python basics to ML models.',
      category: 'Data Science',
      difficulty: 'intermediate',
      tags: 'python,data-science,machine-learning,pandas',
      price: 49.99,
      learningObjectives: 'Master Python for data analysis,Work with Pandas and NumPy,Visualize data with Matplotlib,Build basic ML models with scikit-learn',
    },
    {
      id: uuidv4(),
      title: 'Advanced Cloud Architecture',
      description: 'Design and implement scalable, fault-tolerant cloud architectures on AWS, Azure, and GCP.',
      shortDescription: 'Enterprise cloud architecture patterns.',
      category: 'Cloud Computing',
      difficulty: 'advanced',
      tags: 'aws,azure,gcp,cloud,architecture',
      price: 79.99,
      learningObjectives: 'Design multi-region architectures,Implement auto-scaling and load balancing,Secure cloud infrastructure,Optimize costs and performance',
    },
    {
      id: uuidv4(),
      title: 'Mobile App Development with React Native',
      description: 'Build cross-platform mobile applications using React Native and Expo.',
      shortDescription: 'Build iOS and Android apps with one codebase.',
      category: 'Mobile Development',
      difficulty: 'intermediate',
      tags: 'react-native,mobile,javascript,expo',
      price: 59.99,
      learningObjectives: 'Set up React Native development environment,Build reusable UI components,Handle navigation and state management,Deploy to App Store and Google Play',
    },
    {
      id: uuidv4(),
      title: 'Cybersecurity Fundamentals',
      description: 'Learn essential cybersecurity concepts, tools, and practices to protect digital assets.',
      shortDescription: 'Essential security skills for IT professionals.',
      category: 'Cybersecurity',
      difficulty: 'beginner',
      tags: 'security,networking,ethical-hacking,compliance',
      price: 39.99,
      learningObjectives: 'Understand common attack vectors,Implement network security measures,Perform vulnerability assessments,Apply security best practices',
    },
  ];

  for (const c of courses) {
    const existing = await dataSource.query(
      `SELECT id FROM courses WHERE title = $1 AND "tenantId" = $2 LIMIT 1`,
      [c.title, tenantId],
    );

    if (existing.length > 0) {
      console.log(`  Course "${c.title}" already exists, skipping`);
      c.id = existing[0].id;
    } else {
      await dataSource.query(
        `INSERT INTO courses (id, title, description, "shortDescription", category, difficulty, tags,
          price, "learningObjectives", status, "tenantId", "instructorId")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'published',$10,$11)`,
        [
          c.id,
          c.title,
          c.description,
          c.shortDescription,
          c.category,
          c.difficulty,
          c.tags,
          c.price,
          c.learningObjectives,
          tenantId,
          finalInstructorId,
        ],
      );
    }
  }
  console.log('✅ 5 sample courses seeded');

  // ─── Modules & Lessons for first course ───────────────────
  const webDevCourseId = courses[0].id;

  const existingModules = await dataSource.query(
    `SELECT id FROM modules WHERE "courseId" = $1 LIMIT 1`,
    [webDevCourseId],
  );

  if (existingModules.length === 0) {
    const modules = [
      {
        id: uuidv4(),
        title: 'HTML Foundations',
        description: 'Learn the building blocks of the web.',
        orderIndex: 0,
        lessons: [
          { title: 'What is HTML?', contentType: 'video', durationMinutes: 10, contentBody: 'Introduction to HTML and its history.' },
          { title: 'HTML Document Structure', contentType: 'text', durationMinutes: 15, contentBody: 'DOCTYPE, head, body elements explained.' },
          { title: 'Common HTML Elements', contentType: 'video', durationMinutes: 20, contentBody: 'Working with headings, paragraphs, lists, links, and images.' },
          { title: 'HTML Practice Quiz', contentType: 'quiz', durationMinutes: 5, contentBody: 'Test your HTML knowledge.' },
        ],
      },
      {
        id: uuidv4(),
        title: 'CSS Styling',
        description: 'Make your web pages beautiful.',
        orderIndex: 1,
        lessons: [
          { title: 'CSS Selectors & Properties', contentType: 'video', durationMinutes: 15, contentBody: 'How CSS selectors work.' },
          { title: 'Box Model & Layout', contentType: 'video', durationMinutes: 20, contentBody: 'Understanding the CSS box model.' },
          { title: 'Flexbox Deep Dive', contentType: 'interactive', durationMinutes: 30, contentBody: 'Interactive Flexbox playground.' },
        ],
      },
      {
        id: uuidv4(),
        title: 'JavaScript Essentials',
        description: 'Add interactivity to your websites.',
        orderIndex: 2,
        lessons: [
          { title: 'Variables & Data Types', contentType: 'video', durationMinutes: 15, contentBody: 'let, const, strings, numbers, booleans.' },
          { title: 'Functions & Events', contentType: 'video', durationMinutes: 20, contentBody: 'Writing functions and handling DOM events.' },
          { title: 'Final Project', contentType: 'assignment', durationMinutes: 60, contentBody: 'Build a portfolio website from scratch.' },
        ],
      },
    ];

    for (const mod of modules) {
      await dataSource.query(
        `INSERT INTO modules (id, title, description, "orderIndex", "courseId", "isPublished")
         VALUES ($1,$2,$3,$4,$5,true)`,
        [mod.id, mod.title, mod.description, mod.orderIndex, webDevCourseId],
      );

      for (let i = 0; i < mod.lessons.length; i++) {
        const lesson = mod.lessons[i];
        await dataSource.query(
          `INSERT INTO lessons (id, title, "contentType", "durationMinutes", "contentBody", "orderIndex", "moduleId", "isPublished")
           VALUES ($1,$2,$3,$4,$5,$6,$7,true)`,
          [uuidv4(), lesson.title, lesson.contentType, lesson.durationMinutes, lesson.contentBody, i, mod.id],
        );
      }
    }
    console.log('✅ Modules & lessons created for "Intro to Web Dev"');
  } else {
    console.log('  Modules already exist for "Intro to Web Dev", skipping');
  }

  // ─── Enrollment ───────────────────────────────────────────
  const existingEnrollment = await dataSource.query(
    `SELECT id FROM enrollments WHERE "userId" = $1 AND "courseId" = $2 LIMIT 1`,
    [finalStudentId, webDevCourseId],
  );

  if (existingEnrollment.length === 0) {
    await dataSource.query(
      `INSERT INTO enrollments (id, "userId", "courseId", status, "progressPercentage")
       VALUES ($1,$2,$3,'in_progress',15)`,
      [uuidv4(), finalStudentId, webDevCourseId],
    );
    console.log('✅ Student enrolled in "Intro to Web Dev"');
  } else {
    console.log('  Student already enrolled, skipping');
  }

  // ─── Notifications ───────────────────────────────────────
  const existingNotif = await dataSource.query(
    `SELECT id FROM notifications WHERE "userId" = $1 AND title = 'Welcome to EduSphere AI!' LIMIT 1`,
    [finalStudentId],
  );

  if (existingNotif.length === 0) {
    await dataSource.query(
      `INSERT INTO notifications (id, "userId", type, title, message, "isRead")
       VALUES ($1,$2,'system','Welcome to EduSphere AI!','Your account has been created. Explore courses and start learning today.',false)`,
      [uuidv4(), finalStudentId],
    );
    console.log('✅ Welcome notification created');
  }

  console.log('\n🎉 Seed complete!\n');
  console.log('Default credentials:');
  console.log('  Admin:      admin@edusphere.ai / Admin@123');
  console.log('  Instructor: instructor@edusphere.ai / Instructor@123');
  console.log('  Student:    student@edusphere.ai / Student@123\n');

  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
