//Import 3rd party libraries
const express = require('express')      //CommonJS import of express library from node_modules
const app = express()                   //setup express for use in routing, etc later
const MongoClient = require('mongodb').MongoClient  //for connecting to our db later

//Constants
const PORT = 2121   //the port to host our server on

//Import the environment variables so we don't expose them in code.
require('dotenv').config()

//Database initialization
let db,                                         //access point to db for later in code.
    dbConnectionStr = process.env.DB_STRING,    //the key to connect
    dbName = 'todo'                             //name of the collection

//MongoClient abstracts connecting to MongoDB 
MongoClient.connect(dbConnectionStr, { useUnifiedTopology: true }) //DB_STRING is our key
    .then(client => {                                   //successfully connected
        console.log(`Connected to ${dbName} Database`)  //let ourselves know that on console
        db = client.db(dbName)         //create reference to our db connection with a shorter name
    })
    
//Setup middleware and other express processing related configuration
app.set('view engine', 'ejs')                   //set our templating engine to EJS
app.use(express.static('public'))               //any files in /public are served as is
app.use(express.urlencoded({ extended: true })) // middleware in Express.js is used to parse URL
app.use(express.json())                         //activate json processing middleware


/* ROUTES */
//index route for main page
app.get('/',async (request, response)=>{        //process request & response for main page
    const todoItems = await db.collection('todos').find().toArray() //pull all todos into an array
    const itemsLeft = await db.collection('todos').countDocuments({completed: false}) //array of incomplete todos
    response.render('index.ejs', { items: todoItems, left: itemsLeft }) //render the template based on our data
    // Promise style version of the above code instead of the async / await approach
    // db.collection('todos').find().toArray()
    // .then(data => {
    //     db.collection('todos').countDocuments({completed: false})
    //     .then(itemsLeft => {
    //         response.render('index.ejs', { items: data, left: itemsLeft })
    //     })
    // })
    // .catch(error => console.error(error))    //this would handle errors, missing from async/await approach
})

// route where todos would be added using POST method
app.post('/addTodo', (request, response) => {   //route: /addTodo, process request & response
    //create task in the db under "todos", mark incomplete with whatever name was passed.
    db.collection('todos').insertOne({thing: request.body.todoItem, completed: false})
    .then(result => {               //promise resolved, so...
        console.log('Todo Added')   //notify on server console a todo was added
        response.redirect('/')      //refresh page so user actually sees it
    })
    //UH OH - something went wrong, promise BROKEN (rejected lol)
    .catch(error => console.error(error))
})

// Update our task as completed
app.put('/markComplete', (request, response) => {   //route: /markComplete - process request & response
    //update the task passed to us when clicking update in our mongoDB database "todos" collection
    db.collection('todos').updateOne({thing: request.body.itemFromJS},{
        //$set starts with a $ to distinguish it as a database command for mongodb
        $set: {                 //update the properties below
            completed: true     //mark task as completed
          }
    },{
        sort: {_id: -1},        //sort tasks in the db in descending order (i.e: highest -> lowest)
        upsert: false           //would insert the value if it doesn't exist, but we don't want that
    })
    .then(result => {                       //promise fulfilled
        console.log('Marked Complete')      //let server know about successful operation
        response.json('Marked Complete')    //respond to client with success
    })
    .catch(error => console.error(error))   //something went wrong... WATCH OUT

})

//Route to update our task as not completed
app.put('/markUnComplete', (request, response) => { //route, request & response params
    //update the task passed to us when clicking update in our mongoDB database "todos" collection
    db.collection('todos').updateOne({thing: request.body.itemFromJS},{
        //$set starts with a $ to distinguish it as a database command for mongodb
        $set: {                 //update the properties below
            completed: false    //mark task as NOT completed
          }
    },{
        sort: {_id: -1},        //sort tasks in the db in descending order (i.e: highest -> lowest)
        upsert: false           //would insert the value if it doesn't exist, but we don't want that
    })
    .then(result => {                       //promise fulfilled
        console.log('Marked Complete')      //let server know about successful operation
        response.json('Marked Complete')    //respond to client with success
    })
    .catch(error => console.error(error))   //promise was rejected, display the error

})

//Route to delete an item from the task list
app.delete('/deleteItem', (request, response) => {  //route, request & response params
    //delete an item from the database based on whatever is passed in from the request body
    db.collection('todos').deleteOne({thing: request.body.itemFromJS})
    .then(result => {                   //promise fulfilled
        console.log('Todo Deleted')     //let the server admin know deletion was successful
        response.json('Todo Deleted')   //let the client know the deletion was successful
    })
    .catch(error => console.error(error))   //some kind of error happened and promise was rejected

})

//Start the express server on the given port
app.listen(process.env.PORT || PORT, ()=>{          //process.env.PORT is how online services like render/heroku configure port
    console.log(`Server running on port ${PORT}`)   //let the server admin know which port the server is using
})
