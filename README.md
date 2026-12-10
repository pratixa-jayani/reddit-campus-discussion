# Campus Discussions

**FSD Phase III submission**  
**Benchmark** — Reddit, an online communities platform

## Problem and enhancement

A community member can draft a question that someone has already answered. Repeated questions can split useful replies across several threads.

Campus Discussions adds **Check similar discussions** to the post composer. The API finds up to three similar titles within the selected community. The member can open an existing thread, see its accepted answer when available, or publish their question. The composer keeps the draft when the member opens a match and returns.

The community feed also supports keyword search, an Open or Answered filter, and newest or oldest sorting. Users can create, read, edit, and delete posts, add replies, and mark an answer as accepted.

## Run locally

Requirements are Node.js 22.12 or newer, npm, and a running MongoDB instance. From the application folder in PowerShell:

~~~powershell
npm ci
Copy-Item .env.example .env
npm run seed
npm run build
npm start
~~~

Open [the local app](http://127.0.0.1:3001). The database name and port are configured in the git-ignored .env file.

If MongoDB is installed on Windows but isn't running, start it in a separate terminal from this folder before running the seed command. Adjust the executable path if MongoDB was installed elsewhere.

~~~powershell
New-Item -ItemType Directory -Force .mongo-data | Out-Null
& 'C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe' --dbpath .mongo-data --bind_ip 127.0.0.1
~~~

The seed command inserts three communities and nine example posts. Rerunning it keeps existing sample edits and restores missing sample records. For development, run npm run api and npm run dev in separate terminals and open the address printed by Vite. Vite proxies /api to Express.

## Architecture and screens

~~~text
React + HTML5 + Tailwind CSS
          ↕ Axios / HTTP JSON
   Node.js + Express REST API
          ↕ MongoDB Node.js driver
       MongoDB database
~~~

- **Communities** at / lists the available communities.
- **Community Feed** at /communities/:communityId displays posts and lets users filter them.
- **Create Post** at /communities/:communityId/new checks a draft and publishes it.
- **Thread Details** at /posts/:postId shows replies and the accepted answer.
- **Edit Post** at /posts/:postId/edit saves changes to a post.

React Router connects the screens. React uses useState for draft fields, request status, and results, and useEffect to load data when a route changes. Axios sends and receives JSON. The server validates input, returns JSON errors, and serves the production React build.

## Database schema and matching

~~~text
Community { _id: String, name: String, initials: String, description: String }

Post {
  _id: ObjectId, communityId: String, title: String, description: String,
  createdAt: Date, updatedAt: Date, acceptedReplyId: ObjectId | null,
  replies: [{ _id: ObjectId, text: String, createdAt: Date }]
}
~~~

A compound index on communityId, createdAt, and _id supports reads within a community. The suggestion API uses only the most recent 300 titles in that community. It lowercases each title, splits it into unique words, and drops common filler words. The Jaccard score is the number of shared words divided by the number of distinct words across both titles. The server filters weak matches and returns at most three results, ranked by score. Checking a title leaves the database unchanged.

## API

All paths below are relative to /api.

- **GET /health** checks the MongoDB connection.
- **GET /communities** lists communities.
- **GET /communities/:id/posts** lists posts. Optional query inputs are q, status (open or answered), and sort (newest or oldest).
- **POST /communities/:id/similar-posts** accepts a title and returns a matches array with titles, scores, and accepted-answer references.
- **POST /communities/:id/posts** accepts title and description and returns the saved post with status 201.
- **GET /posts/:id** returns a post and its community.
- **PATCH /posts/:id** saves an edited title and description.
- **DELETE /posts/:id** deletes a post and its embedded replies and returns status 204.
- **POST /posts/:id/replies** appends a reply.
- **PATCH /posts/:id/accepted-answer** accepts a replyId or null to clear the accepted answer.

## Demo and verification

1. Open **Campus Help** and click **Create post**.
2. Enter **How do I reset my campus Wi-Fi password?** and check for similar discussions. **Reset campus Wi-Fi password** should rank first.
3. Open the suggested thread. Point out the accepted answer and use the browser's Back button to show that the draft is still there.
4. Write an unrelated question, publish it, and reload. Edit it, add a reply, and mark the reply as accepted.
5. Return to the feed, search for the post, and try the Answered filter. Delete the demo post when finished.

Verified with a production build, a real MongoDB instance, and Chrome browser tests covering all five screens, JSON validation, match ranking and community scope, draft restoration, CRUD, accepted answers, and mobile width.

## GitHub and deployment

Upload this application folder as the repository root. Commit the lockfile and leave out .env, node_modules, dist, and .mongo-data.

For a hosted demo, connect the repository to a Node web service and configure a dedicated MongoDB database. Use **npm ci --include=dev && npm run build** as the build command and **npm start** as the start command. Set **BIND_HOST=0.0.0.0**, **MONGODB_URI**, and **MONGODB_DB** in the hosting environment, then run the seed command once against that database. Use /api/health as the health check path. [Render Express deployment documentation](https://render.com/docs/deploy-node-express-app)

This exam prototype uses a shared demo workspace. Anyone who can reach its API can modify the demo posts, so use sample data only when hosting it.
