require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Report = require('../models/Report');

const seedDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/social_media_app';
  console.log('Connecting to database for seeding...');

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to database. Purging old records...');

    // Clear existing data
    await User.deleteMany({});
    await Post.deleteMany({});
    await Comment.deleteMany({});
    await Message.deleteMany({});
    await Notification.deleteMany({});
    await Report.deleteMany({});

    console.log('Records purged. Seeding database...');

    // 1. Create Users
    const users = await User.create([
      {
        username: 'admin',
        email: 'admin@app.com',
        password: 'password123',
        fullName: 'System Administrator',
        profilePic: 'https://images.unsplash.com/photo-1607746882042-944635dfe10e?w=150',
        coverPhoto: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800',
        bio: 'Official admin account for community management and platform guidelines support.',
        isAdmin: true
      },
      {
        username: 'johndoe',
        email: 'john@app.com',
        password: 'password123',
        fullName: 'John Doe',
        profilePic: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        coverPhoto: 'https://images.unsplash.com/photo-1618005198143-e5283b519a7f?w=800',
        bio: 'Software engineer by day, open source developer by night. Tech enthusiast! #javascript #react',
        isAdmin: false
      },
      {
        username: 'alice_smith',
        email: 'alice@app.com',
        password: 'password123',
        fullName: 'Alice Smith',
        profilePic: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
        coverPhoto: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
        bio: 'Travel blogger, photographer, and lover of all things nature. 📸 Let explore the world together!',
        isAdmin: false
      },
      {
        username: 'bob_dev',
        email: 'bob@app.com',
        password: 'password123',
        fullName: 'Bob Martinez',
        profilePic: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
        coverPhoto: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800',
        bio: 'Just another tech geek learning web design. Striving for pixel-perfection. #css #uiux',
        isAdmin: false
      },
      {
        username: 'emily_w',
        email: 'emily@app.com',
        password: 'password123',
        fullName: 'Emily Watson',
        profilePic: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
        coverPhoto: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?w=800',
        bio: 'Digital artist creating colorful assets and web illustrations. Open for commissions!',
        isAdmin: false
      }
    ]);

    const [admin, john, alice, bob, emily] = users;

    console.log('Users created. Establishing followers connection networks...');

    // 2. Setup Follow Connections
    // John follows Alice and Bob
    john.following.push(alice._id, bob._id);
    alice.followers.push(john._id);
    bob.followers.push(john._id);

    // Alice follows John, Bob, and Emily
    alice.following.push(john._id, bob._id, emily._id);
    john.followers.push(alice._id);
    bob.followers.push(alice._id);
    emily.followers.push(alice._id);

    // Bob follows John and Alice
    bob.following.push(john._id, alice._id);
    john.followers.push(bob._id);
    alice.followers.push(bob._id);

    // Emily follows John
    emily.following.push(john._id);
    john.followers.push(emily._id);

    await Promise.all([john.save(), alice.save(), bob.save(), emily.save()]);

    console.log('Follow networks established. Creating demo posts...');

    // 3. Create Posts
    const posts = await Post.create([
      {
        user: john._id,
        content: 'Excited to announce I am launching a new full stack dashboard built on React & Tailwind! #webdev #react #javascript #tailwind',
        images: ['https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=600'],
        likes: [alice._id, bob._id],
        reposts: [bob._id],
        sharesCount: 1
      },
      {
        user: alice._id,
        content: 'Catching the sunset over the coast today. Absolutely breathtaking views! 🌅 #travel #photography #adventure #nature',
        images: ['https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?w=600'],
        likes: [john._id, bob._id, emily._id],
        reposts: [john._id],
        sharesCount: 1
      },
      {
        user: bob._id,
        content: 'Quick tip: When building responsive layouts, start mobile-first. It keeps your CSS clean and limits overrides later on! #css #frontend #tips',
        images: [],
        likes: [john._id],
        reposts: [],
        sharesCount: 0
      },
      {
        user: emily._id,
        content: 'Sharing my latest illustration. Inspired by cyberpunk aesthetics. Let me know what you think! 🤖✨ #digitalart #illustration #cyberpunk',
        images: ['https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600'],
        likes: [alice._id, john._id],
        reposts: [alice._id],
        sharesCount: 1
      }
    ]);

    const [post1, post2, post3, post4] = posts;

    // 4. Update saved posts (John saves Alice's sunset post, Alice saves Emily's illustration)
    john.savedPosts.push(post2._id);
    alice.savedPosts.push(post4._id);
    await Promise.all([john.save(), alice.save()]);

    console.log('Posts created. Generating comments...');

    // 5. Create Comments
    const comments = await Comment.create([
      {
        post: post1._id,
        user: alice._id,
        content: 'This looks clean John! Can wait to see the repo.',
        likes: [bob._id],
        replies: [
          {
            user: john._id,
            content: 'Thanks Alice! Uploading it to GitHub tonight.',
            likes: []
          }
        ]
      },
      {
        post: post1._id,
        user: bob._id,
        content: 'Awesome stacks. Are you using Express on the server?',
        likes: [],
        replies: []
      },
      {
        post: post2._id,
        user: john._id,
        content: 'Wow, incredible photo Alice! Where was this taken?',
        likes: [alice._id],
        replies: [
          {
            user: alice._id,
            content: 'Thanks! This is in Big Sur, California 🌊',
            likes: [john._id]
          }
        ]
      }
    ]);

    // Update posts comment count
    post1.commentsCount = 2;
    post2.commentsCount = 1;
    await Promise.all([post1.save(), post2.save()]);

    console.log('Comments and replies created. Sending direct messages...');

    // 6. Create Messages (Prepopulate inbox chat history)
    await Message.create([
      {
        sender: john._id,
        receiver: alice._id,
        content: 'Hey Alice! Saw your photos, they look spectacular.',
        isRead: true
      },
      {
        sender: alice._id,
        receiver: john._id,
        content: 'Hey John, thank you! I appreciate it. How is the dashboard going?',
        isRead: true
      },
      {
        sender: john._id,
        receiver: alice._id,
        content: 'Its going great. Just refining the real-time chat with socket.io today.',
        isRead: true
      },
      {
        sender: alice._id,
        receiver: john._id,
        content: 'Very cool. I have an unread query question, I will send you code sample in a bit.',
        isRead: false
      },
      {
        sender: bob._id,
        receiver: john._id,
        content: 'Hey John! Let me know if you need help with the CSS styling config.',
        isRead: false
      }
    ]);

    console.log('Messages loaded. Triggering notifications logs...');

    // 7. Create Notifications
    await Notification.create([
      {
        sender: alice._id,
        receiver: john._id,
        type: 'like',
        post: post1._id,
        isRead: false
      },
      {
        sender: bob._id,
        receiver: john._id,
        type: 'repost',
        post: post1._id,
        isRead: false
      },
      {
        sender: alice._id,
        receiver: john._id,
        type: 'comment',
        post: post1._id,
        comment: comments[0]._id,
        isRead: false
      },
      {
        sender: emily._id,
        receiver: john._id,
        type: 'follow',
        isRead: false
      }
    ]);

    // 8. Create a dummy report for community monitoring check
    await Report.create({
      reporter: bob._id,
      reportedUser: emily._id,
      post: post4._id,
      reason: 'Flagged illustration copyright verification needed.',
      status: 'pending'
    });

    console.log('Seeding process completed successfully!');
    mongoose.connection.close();
  } catch (error) {
    console.error('Seeding failed with error:', error);
    mongoose.connection.close();
    process.exit(1);
  }
};

seedDB();
