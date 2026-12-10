# reddit-campus Discussion

**FSD Phase III submission**  
**Benchmark** — Reddit, an online communities platform

**Vercel deployment** — [reddit-campus Discussion](https://reddit-campus-discussion.vercel.app/). The frontend is live. Full-stack verification is pending correction of MongoDB Atlas authentication.

## Problem and enhancement

A community member can draft a question that someone has already answered. Repeated questions can split useful replies across several threads.

reddit-campus Discussion adds **Check similar discussions** to the post composer. The API finds up to three similar titles within the selected community. The member can open an existing thread, see its accepted answer when available, or publish their question. The composer keeps the draft when the member opens a match and returns.

The redesigned campus feed supports search across communities, an Open or Answered filter, and sorting by date or votes. Readers can upvote, downvote, and save discussions. Votes are stored in MongoDB and associated with an anonymous browser ID. Saved threads stay in that browser. Users can create, read, edit, and delete posts, add replies, and mark an answer as accepted.

Explore groups by topic, join communities to add sidebar shortcuts, or create a community in two steps. Community records are saved in MongoDB. Joined communities and the light or dark theme preference stay in the current browser.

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

- **Campus Feed** at / shows recent discussions from all communities and supports site-wide search.
- **Explore Communities** at /communities groups communities by topic and supports joining and filtering.
- **Start a Community** at /communities/new collects a topic, name, and description.
- **Community Feed** at /communities/:communityId displays posts and lets users filter them.
- **Saved Threads** at /saved lists posts bookmarked in the current browser.
- **Create Post** at /communities/:communityId/new checks a draft and publishes it.
- **Thread Details** at /posts/:postId shows replies and the accepted answer.
- **Edit Post** at /posts/:postId/edit saves changes to a post.
- **About** at /about explains the campus discussion features and credits the Reddit benchmark.

React Router connects the screens. React uses useState for draft fields, request status, and results, and useEffect to load data when a route changes. Axios sends and receives JSON. The server validates input, returns JSON errors, and serves the production React build.

## Database schema and matching

~~~text
Community { _id: String, name: String, initials: String, description: String, topic: String }

Post {
  _id: ObjectId, communityId: String, title: String, description: String,
  createdAt: Date, updatedAt: Date, acceptedReplyId: ObjectId | null,
  score: Number, votes: { [browserId]: -1 | 1 },
  replies: [{ _id: ObjectId, text: String, createdAt: Date }]
}
~~~

A compound index on communityId, createdAt, and _id supports reads within a community. The suggestion API uses only the most recent 300 titles in that community. It lowercases each title, splits it into unique words, and drops common filler words. The Jaccard score is the number of shared words divided by the number of distinct words across both titles. The server filters weak matches and returns at most three results, ranked by score. Checking a title leaves the database unchanged. Older posts default to zero votes. A single atomic MongoDB update changes the browser’s vote and the post’s total together.

## API

All paths below are relative to /api.

- **GET /health** checks the MongoDB connection.
- **GET /communities** lists communities.
- **POST /communities** accepts a topic, name, and description and returns the created community with status 201. Invalid fields return 400 and a duplicate name slug returns 409.
- **GET /posts** lists posts across communities. An optional comma-separated ids parameter fetches saved posts.
- **GET /communities/:id/posts** lists posts in one community. Both feed endpoints support q, status (open or answered), and sort (newest, oldest, or top).
- **POST /communities/:id/similar-posts** accepts a title and returns a matches array with titles, scores, and accepted-answer references.
- **POST /communities/:id/posts** accepts title and description and returns the saved post with status 201.
- **GET /posts/:id** returns a post and its community.
- **PATCH /posts/:id** saves an edited title and description.
- **PATCH /posts/:id/vote** accepts a value of 1, -1, or 0 (clear). The browser ID is sent in the X-Campus-Visitor header.
- **DELETE /posts/:id** deletes a post and its embedded replies and returns status 204.
- **POST /posts/:id/replies** appends a reply.
- **PATCH /posts/:id/accepted-answer** accepts a replyId or null to clear the accepted answer.

## Demo and verification

1. Open **Campus Help** and click **New post**.
2. Enter **How do I reset my campus Wi-Fi password?** and check for similar discussions. **Reset campus Wi-Fi password** should rank first.
3. Open the suggested thread. Point out the accepted answer and use the browser's Back button to show that the draft is still there.
4. Write an unrelated question, publish it, and reload. Edit it, add a reply, and mark the reply as accepted.
5. Return to the feed, search for the post, and try the Answered filter. Upvote and save the post, then open **Saved** and reload to show that both actions persisted. Delete the demo post when finished.

Verified in a production build with MongoDB and Chrome. Browser checks covered navigation, search, sorting, filters, matching, draft restoration, CRUD, replies, voting, saving, joining, community creation, both themes, and the mobile layout. API checks covered input validation, match ranking, community scope, duplicate community names, and concurrent voting.

## GitHub and deployment

Upload this application folder as the repository root. Commit the lockfile and leave out .env, node_modules, dist, and .mongo-data.

### Vercel

Import the GitHub repository as a Vite project with the repository root as the project directory. Vercel builds the React app with **npm run build** and serves the **dist** directory. The **api/handler.js** function runs the same Express API as the local server. **vercel.json** routes API requests to the function and handles direct links to React pages.

Set **MONGODB_URI** to a reachable MongoDB connection string in the Vercel project environment and **MONGODB_DB** to **campus_discussions**. Give the database user access to create the application's index and read and write the demo data. Populate the database once with **npm run seed** from a machine authorized to connect to the database. Use **/api/health** to verify the connection after deploying. [Vite on Vercel documentation](https://vercel.com/docs/frameworks/frontend/vite)

This exam prototype uses a shared demo workspace. Anyone who can reach its API can modify the demo posts, so use sample data only when hosting it.
