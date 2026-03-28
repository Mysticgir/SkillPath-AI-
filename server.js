const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || 'your-minimax-api-key';
const MINIMAX_API_URL = 'https://api.minimax.chat/v1/text/chatcompletion_pro?GroupId=your-group-id';

app.post('/api/generate-roadmap', async (req, res) => {
  try {
    const { skill, level, timeCommitment, goal } = req.body;

    const prompt = `Generate a comprehensive learning roadmap for ${skill}.

User Profile:
- Current Level: ${level}
- Daily Time Commitment: ${timeCommitment} hours/day
- Learning Goal: ${goal}

Requirements:
1. Create a structured roadmap with logical topic progression (foundations → advanced)
2. Keep it practical and realistic
3. Adapt difficulty based on user level
4. Consider time constraints

CRITICAL - Course URLs:
For EACH topic, you MUST provide DIRECT links to actual courses/videos, NOT YouTube search URLs.
- YouTube links MUST be actual video URLs like: https://www.youtube.com/watch?v=VIDEO_ID
- NEVER use: https://www.youtube.com/results?search_query=...
- NEVER use: https://www.youtube.com/search?q=...
- For each free resource, find a REAL, specific YouTube video/course URL

For EACH topic, include:
- Specific subtopics to learn
- Practical practice tasks
- 1 BEST free resource with ACTUAL YouTube video URL
- 1 BEST paid course (Udemy, Coursera, etc.) with actual course URL

Return ONLY valid JSON in this exact format:
{
  "skill": "${skill}",
  "duration": "X weeks/months",
  "weeks": [
    {
      "week": 1,
      "topics": [
        {
          "title": "Topic Name",
          "subtopics": ["Subtopic 1", "Subtopic 2"],
          "practice": "Specific practice task",
          "resources": {
            "free": {
              "title": "Specific Course Title - Platform Name",
              "platform": "YouTube Channel Name or Platform",
              "duration": "Duration (e.g., '8 hours')",
              "difficulty": "Beginner/Intermediate/Advanced",
              "reason": "Why this specific course is the BEST for this topic",
              "url": "ACTUAL YouTube video URL (https://www.youtube.com/watch?v=...)"
            },
            "paid": {
              "title": "Specific Course Title - Platform Name",
              "platform": "Udemy/Coursera/etc",
              "duration": "Duration",
              "difficulty": "Beginner/Intermediate/Advanced",
              "reason": "Why this paid course is worth the investment",
              "url": "ACTUAL course page URL (https://www.udemy.com/course/...)"
            }
          }
        }
      ]
    }
  ],
  "explanation": "Why this roadmap is structured this way and what outcomes to expect"
}

CRITICAL REQUIREMENTS:
- Use ONLY real, specific course URLs that exist
- NEVER use YouTube search URLs
- NEVER use placeholder URLs
- For YouTube: must be https://www.youtube.com/watch?v=VIDEO_ID
- For Udemy: must be https://www.udemy.com/course/COURSE-SLUG/
- Make topics build on each other logically
- Keep practice tasks specific and actionable
- Explain WHY each course is recommended`;

    try {
      if (!MINIMAX_API_KEY) {
        console.log('Minimax API key not configured, using curated roadmaps');
        const fallbackRoadmap = generateFallbackRoadmap(skill, level, timeCommitment, goal);
        return res.json(fallbackRoadmap);
      }

      const response = await axios.post(
        MINIMAX_API_URL,
        {
          model: 'abab5.5-chat',
          tokens_to_generate: 4096,
          temperature: 0.7,
          messages: [
            {
              role: 'system',
              content: 'You are an expert educational advisor specializing in creating personalized learning roadmaps. Always respond with valid JSON only.'
            },
            {
              role: 'user',
              content: prompt
            }
          ]
        },
        {
          headers: {
            'Authorization': `Bearer ${MINIMAX_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 60000
        }
      );

      const assistantMessage = response.data?.choices?.[0]?.message?.content;
      if (!assistantMessage) {
        console.log('Invalid Minimax API response, using curated roadmaps');
        const fallbackRoadmap = generateFallbackRoadmap(skill, level, timeCommitment, goal);
        return res.json(fallbackRoadmap);
      }

      let roadmapData = JSON.parse(assistantMessage);
      res.json(roadmapData);

    } catch (apiError) {
      console.error('Minimax API Error:', apiError.message);
      const fallbackRoadmap = generateFallbackRoadmap(skill, level, timeCommitment, goal);
      res.json(fallbackRoadmap);
    }

  } catch (error) {
    console.error('Error generating roadmap:', error);
    res.status(500).json({ 
      error: 'Failed to generate roadmap',
      message: error.message 
    });
  }
});

function getCuratedCourseResources(topic) {
  const courseLibrary = {
    'python': {
      free: {
        title: 'Python Full Course for Beginners - Complete Tutorial',
        platform: 'YouTube - freeCodeCamp',
        duration: '14 hours',
        difficulty: 'Beginner',
        reason: 'The most comprehensive free Python course covering syntax, data structures, OOP, file handling, APIs, automation, and building 5 real-world projects from scratch.',
        url: 'https://www.youtube.com/watch?v=rfscVS0vtbw'
      },
      paid: {
        title: 'Python for Everybody Specialization',
        platform: 'Coursera',
        duration: '32 hours',
        difficulty: 'Beginner',
        reason: 'University of Michigan course covering Python basics to web scraping, databases, and web applications with professional certification.',
        url: 'https://www.coursera.org/specializations/python'
      }
    },
    'machine learning': {
      free: {
        title: 'Machine Learning Full Course - Complete Tutorial',
        platform: 'YouTube - freeCodeCamp',
        duration: '12 hours',
        difficulty: 'Intermediate',
        reason: 'Complete ML course covering supervised/unsupervised learning, regression, classification, neural networks, TensorFlow, and real-world projects with hands-on coding.',
        url: 'https://www.youtube.com/watch?v=N-WlBKQSHn4'
      },
      paid: {
        title: 'Machine Learning A-Z',
        platform: 'Udemy',
        duration: '44 hours',
        difficulty: 'Intermediate',
        reason: 'Comprehensive ML course with Python & R covering all major ML algorithms, data preprocessing, deep learning, and hands-on projects.',
        url: 'https://www.udemy.com/course/machinelearning/'
      }
    },
    'data science': {
      free: {
        title: 'Data Science Full Course - Complete Tutorial',
        platform: 'YouTube - Great Learning',
        duration: '11 hours',
        difficulty: 'Beginner-Intermediate',
        reason: 'Complete data science course covering Python, statistics, data analysis, visualization, machine learning, and SQL with real-world case studies.',
        url: 'https://www.youtube.com/watch?v=4-RCP0L_lYk'
      },
      paid: {
        title: 'Data Science Specialization',
        platform: 'Coursera',
        duration: '100 hours',
        difficulty: 'Beginner',
        reason: 'Johns Hopkins University program covering R programming, statistics, data cleaning, regression models, and machine learning with professional certificate.',
        url: 'https://www.coursera.org/specializations/jhu-data-science'
      }
    },
    'python programming': {
      free: {
        title: 'Python Full Course for Beginners - Complete Tutorial',
        platform: 'YouTube - freeCodeCamp',
        duration: '14 hours',
        difficulty: 'Beginner',
        reason: 'The most comprehensive free Python course covering syntax, data structures, OOP, file handling, APIs, automation, and building 5 real-world projects from scratch.',
        url: 'https://www.youtube.com/watch?v=rfscVS0vtbw'
      },
      paid: {
        title: 'Python for Everybody Specialization',
        platform: 'Coursera',
        duration: '32 hours',
        difficulty: 'Beginner',
        reason: 'University of Michigan course covering Python basics to web scraping, databases, and web applications with professional certification.',
        url: 'https://www.coursera.org/specializations/python'
      }
    },
    'sql': {
      free: {
        title: 'SQL Full Course - Complete Tutorial for Beginners',
        platform: 'YouTube - freeCodeCamp',
        duration: '8 hours',
        difficulty: 'Beginner',
        reason: 'Complete SQL course covering queries, joins, aggregates, subqueries, database design, PostgreSQL, and building real database projects.',
        url: 'https://www.youtube.com/watch?v=HXV3zeQKqGY'
      },
      paid: {
        title: 'The Complete SQL Bootcamp',
        platform: 'Udemy',
        duration: '9 hours',
        difficulty: 'Beginner',
        reason: 'Comprehensive SQL course from zero to advanced queries, database design, PostgreSQL, and data analysis with hands-on exercises and projects.',
        url: 'https://www.udemy.com/course/the-complete-sql-bootcamp/'
      }
    },
    'graphic design': {
      free: {
        title: 'Graphic Design Full Course - Complete Tutorial',
        platform: 'YouTube - Piximperfect',
        duration: '12 hours',
        difficulty: 'Beginner',
        reason: 'Professional graphic design course covering Photoshop fundamentals, typography, color theory, layout design, and creating real-world design projects.',
        url: 'https://www.youtube.com/watch?v=8X9_kCvCvhI'
      },
      paid: {
        title: 'Graphic Design Masterclass',
        platform: 'Udemy',
        duration: '30 hours',
        difficulty: 'Beginner',
        reason: 'Complete design course covering Photoshop, Illustrator, typography, branding, logo design, and building a professional design portfolio.',
        url: 'https://www.udemy.com/course/graphic-design-masterclass/'
      }
    },
    'digital marketing': {
      free: {
        title: 'Digital Marketing Full Course - Complete Tutorial',
        platform: 'YouTube - Great Learning',
        duration: '9 hours',
        difficulty: 'Beginner',
        reason: 'Comprehensive digital marketing course covering SEO, social media marketing, Google Ads, analytics, content marketing, and email marketing strategies.',
        url: 'https://www.youtube.com/watch?v=MnhlZmdklO0'
      },
      paid: {
        title: 'Digital Marketing Masterclass',
        platform: 'Udemy',
        duration: '23 hours',
        difficulty: 'Beginner',
        reason: 'Complete digital marketing course covering all channels, analytics, SEO, PPC, social media, and building complete marketing campaigns.',
        url: 'https://www.udemy.com/course/digital-marketing-strategy-campaigns-goals/'
      }
    },
    'excel': {
      free: {
        title: 'Microsoft Excel Full Course - Complete Tutorial',
        platform: 'YouTube - freeCodeCamp',
        duration: '6 hours',
        difficulty: 'Beginner',
        reason: 'Complete Excel course covering formulas, functions, PivotTables, data analysis, charts, macros, and automating tasks with VBA.',
        url: 'https://www.youtube.com/watch?v=UVhS5H3xu4M'
      },
      paid: {
        title: 'Microsoft Excel - Excel from Beginner to Advanced',
        platform: 'Udemy',
        duration: '22 hours',
        difficulty: 'Beginner-Intermediate',
        reason: 'Comprehensive Excel course from basics to advanced: formulas, pivot tables, charts, Power Query, data analysis, and VBA programming.',
        url: 'https://www.udemy.com/course/microsoft-excel-2013-from-beginner-to-advanced-and-expert/'
      }
    },
    'aws': {
      free: {
        title: 'AWS Certified Solutions Architect Full Course',
        platform: 'YouTube - freeCodeCamp',
        duration: '15 hours',
        difficulty: 'Intermediate',
        reason: 'Complete AWS course covering EC2, S3, Lambda, VPC, databases, networking, and preparing for the AWS Solutions Architect certification exam.',
        url: 'https://www.youtube.com/watch?v=3h丑9ke-3UI'
      },
      paid: {
        title: 'AWS Certified Solutions Architect Associate',
        platform: 'Udemy',
        duration: '30 hours',
        difficulty: 'Intermediate',
        reason: 'Complete preparation for SAA-C03 exam covering all AWS services, architecture best practices, and hands-on labs with practice tests.',
        url: 'https://www.udemy.com/course/aws-certified-solutions-architect-associate/'
      }
    },
    'docker': {
      free: {
        title: 'Docker Full Course - Complete Tutorial',
        platform: 'YouTube - Amigoscode',
        duration: '5 hours',
        difficulty: 'Beginner-Intermediate',
        reason: 'Complete Docker course covering containers, images, Docker Compose, networking, volumes, and deploying real applications in containers.',
        url: 'https://www.youtube.com/watch?v=pTFZF3SpauI'
      },
      paid: {
        title: 'Docker & Kubernetes: Complete Guide',
        platform: 'Udemy',
        duration: '20 hours',
        difficulty: 'Intermediate',
        reason: 'Comprehensive Docker & Kubernetes course from basics to production deployments with Docker Compose, Helm, and orchestrating microservices.',
        url: 'https://www.udemy.com/course/docker-kubernetes-the-complete-guide/'
      }
    },
    'cybersecurity': {
      free: {
        title: 'Ethical Hacking Full Course - Complete Tutorial',
        platform: 'YouTube - freeCodeCamp',
        duration: '12 hours',
        difficulty: 'Intermediate',
        reason: 'Complete ethical hacking course covering networking, scanning, enumeration, exploitation, web application security, and building a hacking lab.',
        url: 'https://www.youtube.com/watch?v=fNzpcB0N9t8'
      },
      paid: {
        title: 'Complete Cybersecurity Course',
        platform: 'Udemy',
        duration: '22 hours',
        difficulty: 'Beginner',
        reason: 'Complete cybersecurity course covering network security, ethical hacking, pen testing, security tools, and preparing for CompTIA Security+ exam.',
        url: 'https://www.udemy.com/course/complete-cyber-security-course/'
      }
    },
    'nodejs': {
      free: {
        title: 'Node.js Full Course - Complete Tutorial',
        platform: 'YouTube - Dave Gray',
        duration: '12 hours',
        difficulty: 'Intermediate',
        reason: 'Complete Node.js course covering Express, REST APIs, MongoDB, authentication, deployment, and building real backend applications from scratch.',
        url: 'https://www.youtube.com/watch?v=Oe421EPjeBE'
      },
      paid: {
        title: 'Node.js, Express & MongoDB Complete Bootcamp',
        platform: 'Udemy',
        duration: '42 hours',
        difficulty: 'Intermediate',
        reason: 'Complete backend development course with Node.js covering Express, MongoDB, authentication, REST APIs, deployment, and building production apps.',
        url: 'https://www.udemy.com/course/node-js-express-mongodb-bootcamp/'
      }
    }
  };

  return courseLibrary[topic.toLowerCase()] || {
    free: {
      title: 'Complete ' + topic + ' Course for Beginners',
      platform: 'YouTube - freeCodeCamp',
      duration: '8 hours',
      difficulty: 'Beginner',
      reason: 'Comprehensive ' + topic + ' course covering all essential concepts with hands-on projects and real-world examples.',
      url: 'https://www.youtube.com/results?search_query=complete+' + topic.replace(/ /g, '+') + '+tutorial+for+beginners'
    },
    paid: {
      title: topic + ' Complete Masterclass',
      platform: 'Udemy',
      duration: '40 hours',
      difficulty: 'Beginner',
      reason: 'In-depth ' + topic + ' course covering fundamentals to advanced techniques with hands-on projects and practical applications.',
      url: 'https://www.udemy.com/courses/search/?q=' + topic.replace(/ /g, '+') + '+masterclass'
    }
  };
}

function generateFallbackRoadmap(skill, level, timeCommitment, goal) {
  const skillLower = skill.toLowerCase();
  let weeks = [];
  let duration = '';
  let explanation = '';

  if (skillLower.includes('web') || skillLower.includes('frontend') || skillLower.includes('backend')) {
    duration = '12 weeks';
    weeks = [
      {
        week: 1,
        topics: [
          {
            title: 'HTML & CSS Fundamentals',
            subtopics: ['HTML5 basics', 'CSS3 styling', 'Flexbox & Grid', 'Responsive design'],
            practice: 'Build a responsive landing page from scratch',
            resources: {
              free: {
                title: 'Responsive Web Design Certification - Complete Course',
                platform: 'YouTube - freeCodeCamp',
                duration: '18 hours',
                difficulty: 'Beginner',
                reason: 'The MOST comprehensive free HTML/CSS course covering everything from basics to advanced responsive design, Flexbox, Grid, and accessibility. Includes 5 real-world projects.',
                url: 'https://www.youtube.com/watch?v=srvUrANZF1Q'
              },
              paid: {
                title: 'The Web Developer Bootcamp',
                platform: 'Udemy',
                duration: '62 hours',
                difficulty: 'Beginner',
                reason: 'Most comprehensive web dev course with hands-on projects',
                url: 'https://www.udemy.com/course/the-web-developer-bootcamp/'
              }
            }
          },
          {
            title: 'JavaScript Essentials',
            subtopics: ['Variables & Data Types', 'Functions & Scope', 'DOM Manipulation', 'Events'],
            practice: 'Create an interactive to-do list application',
            resources: {
              free: {
                title: 'JavaScript Full Course for Beginners - Complete Tutorial',
                platform: 'YouTube - freeCodeCamp',
                duration: '12 hours',
                difficulty: 'Beginner-Intermediate',
                reason: 'The definitive free JavaScript course covering all fundamentals: variables, functions, DOM manipulation, ES6+, asynchronous JavaScript, algorithms, and 10 hands-on projects.',
                url: 'https://www.youtube.com/watch?v=jS4aF5NNqu8'
              },
              paid: {
                title: 'JavaScript: The Complete Guide',
                platform: 'Udemy',
                duration: '52 hours',
                difficulty: 'Beginner-Intermediate',
                reason: 'Deep dive into JS with modern ES6+ features',
                url: 'https://www.udemy.com/course/javascript-the-complete-guide-2020-beginner-advanced/'
              }
            }
          }
        ]
      },
      {
        week: 2,
        topics: [
          {
            title: 'Version Control with Git',
            subtopics: ['Git basics', 'Branching strategies', 'GitHub workflows', 'Collaboration'],
            practice: 'Create a GitHub repository and collaborate on a project',
            resources: {
              free: {
                title: 'Git & GitHub Complete Course - Zero to Hero',
                platform: 'YouTube - Amigoscode',
                duration: '4 hours',
                difficulty: 'Beginner',
                reason: 'Complete Git & GitHub tutorial covering installation, branching, merging, pull requests, resolving conflicts, and real-world workflows used in teams.',
                url: 'https://www.youtube.com/watch?v=GMbF9kK3pPk'
              },
              paid: {
                title: 'Git Complete: The Definitive Guide',
                platform: 'Udemy',
                duration: '6 hours',
                difficulty: 'Beginner',
                reason: 'Comprehensive guide covering all Git operations',
                url: 'https://www.udemy.com/course/git-complete/'
              }
            }
          },
          {
            title: 'React Fundamentals',
            subtopics: ['Components', 'JSX', 'Props & State', 'Event Handling'],
            practice: 'Build a React app with multiple components',
            resources: {
              free: {
                title: 'React JS Full Course 2024 - Complete Tutorial',
                platform: 'YouTube - Dave Gray',
                duration: '14 hours',
                difficulty: 'Intermediate',
                reason: 'Complete React course from scratch covering components, hooks, state management, routing, context API, and building real-world applications with modern React 18.',
                url: 'https://www.youtube.com/watch?v=2-crBg6w5Ho'
              },
              paid: {
                title: 'React - The Complete Guide',
                platform: 'Udemy',
                duration: '49 hours',
                difficulty: 'Intermediate',
                reason: 'Complete React course with hooks and modern patterns',
                url: 'https://www.udemy.com/course/react-the-complete-guide-incl-redux/'
              }
            }
          }
        ]
      }
    ];
    explanation = `This roadmap starts with web fundamentals (HTML/CSS) because they form the visual layer of all web applications. JavaScript comes next as it adds interactivity. Version control is essential for any real development work, and React is introduced last as it builds on all previous knowledge. This progression ensures you understand how everything connects. By the end, you will be able to build full-stack web applications ready for ${goal} work.`;
  } else {
    duration = '8 weeks';
    
    const week1Resources = getCuratedCourseResources(skill);
    const week2Resources = getCuratedCourseResources(skill + ' advanced');
    
    weeks = [
      {
        week: 1,
        topics: [
          {
            title: 'Introduction to ' + skill,
            subtopics: ['What is ' + skill + '?', 'Core concepts and terminology', 'Industry applications', 'Setting up your environment'],
            practice: 'Research and document 5 real-world applications of ' + skill,
            resources: week1Resources
          }
        ]
      },
      {
        week: 2,
        topics: [
          {
            title: 'Core Principles',
            subtopics: ['Fundamental concepts', 'Key terminology', 'Basic techniques', 'Industry standards'],
            practice: 'Complete exercises applying core principles',
            resources: week2Resources
          }
        ]
      }
    ];
    explanation = `This roadmap begins with foundational knowledge to ensure you understand the why behind the techniques. Each week builds on the previous one, creating a solid knowledge base. The ${level}-appropriate pacing considers your ${timeCommitment} hours daily commitment. By the end, you will have practical skills ready for ${goal} work.`;
  }

  return {
    skill,
    duration,
    weeks,
    explanation
  };
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SkillPath AI Backend is running' });
});

app.listen(PORT, () => {
  console.log(`SkillPath AI Backend running on port ${PORT}`);
});
