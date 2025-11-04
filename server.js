// server.js
const express = require("express");
const fs = require("fs");
const cors = require("cors");
const nodemailer = require("nodemailer");

const app = express();
app.use(cors());
app.use(express.json());

// --- FILE DEFINITIONS ---
const LOGIN_FILE = "./logins.json";
const ORDERS_FILE = "./orders.json";
const CHATS_FILE = "./chats.json";
const BLOGS_FILE = "./blogs.json";

// --- HELPER FUNCTIONS ---

// Helper function to safely read JSON and ensure a specific structure
const safeReadJSON = (filePath, defaultContent) => {
    try {
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, JSON.stringify(defaultContent, null, 2));
            return defaultContent;
        }
        const data = fs.readFileSync(filePath, 'utf8');
        // Handle empty or invalid file content
        const parsedData = JSON.parse(data || JSON.stringify(defaultContent));
        
        // Ensure the parsed data matches the expected default structure
        if (filePath === CHATS_FILE && !Array.isArray(parsedData.groups)) {
            return { groups: [] };
        }
        if (filePath !== CHATS_FILE && !Array.isArray(parsedData)) {
            return defaultContent;
        }

        return parsedData;
    } catch (error) {
        console.error(`Error reading/parsing ${filePath}:`, error.message);
        // Write default content back if parsing fails
        fs.writeFileSync(filePath, JSON.stringify(defaultContent, null, 2));
        return defaultContent;
    }
};

const writeJSON = (filePath, data) => fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

const readLogins = () => safeReadJSON(LOGIN_FILE, []);
const writeLogins = (data) => writeJSON(LOGIN_FILE, data);

const readOrders = () => safeReadJSON(ORDERS_FILE, []);
const writeOrders = (data) => writeJSON(ORDERS_FILE, data);

// CHATS file must contain the { groups: [] } structure
const readChats = () => safeReadJSON(CHATS_FILE, { groups: [] });
const writeChats = (data) => writeJSON(CHATS_FILE, data);

const readBlogs = () => safeReadJSON(BLOGS_FILE, []);
const writeBlogs = (data) => writeJSON(BLOGS_FILE, data);


// ------------------- Nodemailer Setup -------------------
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "agriverse.fast@gmail.com",
        pass: "zmyoquafhbqijpon"
    }
});

// ------------------- AUTH & PROFILE ROUTES -------------------

app.post("/register", (req, res) => {
    const { username, firstName, lastName, email, phone, password } = req.body;
    if (!username || !firstName || !lastName || !email || !phone || !password)
        return res.status(400).json({ success: false, message: "All fields are required" });

    const users = readLogins();
    if (users.find(u => u.email === email))
        return res.json({ success: false, message: "User with this email already exists" });

    users.push({ username, firstName, lastName, email, phone, password });
    writeLogins(users);
    res.json({ success: true, message: "Registration successful", email });
});

app.post("/login", (req, res) => {
    const { email, password } = req.body;
    const users = readLogins();
    const user = users.find(u => u.email === email && u.password === password);
    if (user) res.json({ success: true, user });
    else res.json({ success: false, message: "Invalid email or password" });
});

app.post("/profile", (req, res) => {
    const { email } = req.body;
    const users = readLogins();
    const user = users.find(u => u.email === email);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const orders = readOrders().filter(o => o.email === email);
    res.json({ success: true, user, orders });
});

// ------------------- PLACE ORDER -------------------
app.post("/place-order", (req, res) => {
    const order = req.body;
    const orders = readOrders();
    orders.push(order);
    writeOrders(orders);

    const mailOptions = {
        from: `"FAST Agriculture" <agriverse.fast@gmail.com>`,
        to: order.email,
        subject: `Order Confirmation - FAST #${order.orderNumber}`,
        html: `<h2>Thank you for your order, ${order.name}!</h2>
               <p>Your order has been placed successfully.</p>
               <hr>
               <p><b>Order Number:</b> ${order.orderNumber}</p>
               <p><b>Product:</b> ${order.product}</p>
               <p><b>Price:</b> ₹${order.price}</p>
               <p><b>Date:</b> ${new Date(order.date).toLocaleString()}</p>
               <hr>
               <p>This is an automated message — please do not reply.</p>`
    };

    transporter.sendMail(mailOptions, (err, info) => {
        if (err) console.error("Email error:", err);
        else console.log("Email sent:", info.response);
    });

    res.json({ success: true, message: "Order saved and email sent" });
});

// ------------------- CHAT ROUTES -------------------

// GET all available groups
app.get("/groups", (req, res) => {
    // This now relies on readChats() ensuring the .groups property exists
    res.json(readChats().groups);
});

// GET messages for a specific group
app.post("/groups/:id/messages", (req, res) => {
    const groupId = parseInt(req.params.id);
    const chats = readChats();
    const group = chats.groups.find(g => g.id === groupId); 

    if (!group) return res.status(404).json({ success: false, message: "Group not found" });
    
    res.json({ success: true, group: group });
});

// CREATE a new group (Fixes LINE 159 error)
app.post("/create-group", (req, res) => {
    const { name, creatorUsername, creatorEmail } = req.body;
    const chats = readChats();
    
    const newId = Date.now(); 

    const newGroup = {
        id: newId,
        name: name,
        creator: creatorUsername,
        members: [{ username: creatorUsername, email: creatorEmail }],
        messages: [] 
    };
    
    // LINE 159: This is now guaranteed to work because readChats() ensures 'chats' has a 'groups' array.
    chats.groups.push(newGroup); 
    writeChats(chats);
    
    res.json({ success: true, group: newGroup });
});

// JOIN a group
app.post("/groups/:id/join", (req, res) => {
    const groupId = parseInt(req.params.id);
    const { username, email } = req.body;
    const chats = readChats();
    const group = chats.groups.find(g => g.id === groupId);

    if (!group) return res.status(404).json({ success: false, message: "Group not found" });
    
    if (!group.members.find(m => m.email === email)) {
        group.members.push({ username, email });
        writeChats(chats);
    }
    
    res.json({ success: true, group });
});

// LEAVE a group
app.post("/groups/:id/leave", (req, res) => {
    const groupId = parseInt(req.params.id);
    const { email } = req.body;
    const chats = readChats();
    const group = chats.groups.find(g => g.id === groupId);

    if (!group) return res.status(404).json({ success: false, message: "Group not found" });
    
    group.members = group.members.filter(m => m.email !== email);
    writeChats(chats);
    
    res.json({ success: true, group });
});

// SEND a message
app.post("/groups/:id/send", (req, res) => {
    const groupId = parseInt(req.params.id);
    const { username, message } = req.body;
    const chats = readChats();
    const group = chats.groups.find(g => g.id === groupId);

    if (!group) return res.status(404).json({ success: false, message: "Group not found" });
    
    const newMessage = {
        id: Date.now(),
        username: username,
        text: message,
        timestamp: new Date().toLocaleString()
    };
    
    group.messages.push(newMessage);
    writeChats(chats);
    
    res.json({ success: true, message: newMessage });
});

// DELETE a group
app.post("/groups/:id/delete", (req, res) => {
    const groupId = parseInt(req.params.id);
    const chats = readChats();
    
    chats.groups = chats.groups.filter(g => g.id !== groupId);
    writeChats(chats);
    
    res.json({ success: true, message: "Group successfully deleted" });
});

// ------------------- BLOG ROUTES -------------------

// GET all blogs
app.get("/blogs", (req, res) => {
    res.json(readBlogs());
});

// POST a new blog
app.post("/blogs/post", (req, res) => {
    const newBlog = req.body;
    const blogs = readBlogs();
    
    // 💡 Save the creatorEmail to the blog post object
    const { creatorUsername, creatorEmail } = newBlog; 

    const postToSave = {
        id: Date.now(),
        date: new Date().toLocaleString(),
        comments: [], 
        title: newBlog.title,
        imageUrl: newBlog.imageUrl,
        description: newBlog.description,
        creatorUsername: creatorUsername,
        creatorEmail: creatorEmail // Saved for secure deletion check
    }

    blogs.unshift(postToSave); 
    writeBlogs(blogs);
    
    res.json({ success: true, blog: postToSave });
});

// POST a comment on a blog
app.post("/blogs/:id/comment", (req, res) => {
    const blogId = parseInt(req.params.id);
    const { username, commentText } = req.body;
    const blogs = readBlogs();
    
    const blog = blogs.find(b => parseInt(b.id) === blogId); // Ensure ID is parsed for comparison

    if (!blog) return res.status(404).json({ success: false, message: "Blog post not found" });
    
    const newComment = {
        id: Date.now(),
        username: username,
        text: commentText,
        timestamp: new Date().toLocaleString()
    };
    
    blog.comments.push(newComment);
    writeBlogs(blogs);
    
    res.json({ success: true, comment: newComment });
});

// DELETE a blog post
// DELETE a blog post
app.post("/blogs/:id/delete", (req, res) => {
    const blogId = parseInt(req.params.id);
    const { creatorEmail } = req.body;

    if (!creatorEmail) {
        return res.status(400).json({ success: false, message: "Missing creator email." });
    }

    const blogs = readBlogs();
    const blogToDelete = blogs.find(b => parseInt(b.id) === blogId);

    // Check if blog exists
    if (!blogToDelete) {
        return res.status(404).json({ success: false, message: "Blog not found." });
    }

    // Check if authorized
    if (blogToDelete.creatorEmail !== creatorEmail) {
        return res.status(403).json({ success: false, message: "Unauthorized: Only the creator can delete this blog." });
    }

    // Delete the blog
    const updatedBlogs = blogs.filter(b => parseInt(b.id) !== blogId);
    writeBlogs(updatedBlogs);

    console.log(`✅ Blog deleted by ${creatorEmail}:`, blogToDelete.title);
    res.json({ success: true, message: "Blog deleted successfully." });
});



// ------------------- START SERVER -------------------
app.listen(3000, () => console.log("🚀 Server running on http://localhost:3000"));
