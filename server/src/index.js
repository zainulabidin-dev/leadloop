import {config} from "./config/env.js";import {createApp} from "./app.js";import {LeadService} from "./services/leadService.js";import {MemoryStore} from "./store/memoryStore.js";import {MongoStore} from "./store/mongoStore.js";
let store;if(config.mongoUri){store=new MongoStore(config.mongoUri);await store.connect();console.log("MongoDB connected");}else{store=new MemoryStore();console.log("Demo mode: seeded in-memory sample data");}
const service=new LeadService(store);await service.seedIfEmpty();
createApp(service).listen(config.port,()=>console.log(`LeadLoop API on http://localhost:${config.port}`));
