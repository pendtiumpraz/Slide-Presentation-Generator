// DOM Elements
const generateBtn = document.getElementById('generateBtn');
const previousSlideBtn = document.getElementById('previousSlide');
const nextSlideBtn = document.getElementById('nextSlide');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const exportBtn = document.getElementById('exportBtn');
const exportModal = document.getElementById('exportModal');
const closeModal = document.querySelector('.close-modal');
const exportHTMLBtn = document.getElementById('exportHTML');
const exportPDFBtn = document.getElementById('exportPDF');
const exportPPTXBtn = document.getElementById('exportPPTX');
const exportStandardPPTBtn = document.getElementById('exportStandardPPT');
const slideCounter = document.getElementById('slideCounter');
const loaderContainer = document.getElementById('loader');
const presentationContainer = document.getElementById('presentationContainer');
const slidesContainer = document.getElementById('slidesContainer');

// Fullscreen Controls
const fullscreenControls = document.getElementById('fullscreenControls');
const fsPreBtn = document.getElementById('fsPreBtn');
const fsNextBtn = document.getElementById('fsNextBtn');
const fsExitBtn = document.getElementById('fsExitBtn');
const fsSlideCounter = document.getElementById('fsSlideCounter');

// DeepSeek API configuration
const apiEndpoint = 'https://api.hyperbolic.xyz/v1/chat/completions';
const apiKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJwZW5kdGl1bXByYXpAZ21haWwuY29tIiwiaWF0IjoxNzM4Mzc2NTUwfQ.i1gN4haqrpwa9aBGrWuA9juNw1ldyAbwc85sMw4iqqs';
const apiModel = 'deepseek-ai/DeepSeek-V3';

// DeepSeek Image Generation API configuration
const imageApiEndpoint = 'https://api.hyperbolic.xyz/v1/image/generation';
const imageApiModel = 'FLUX.1-dev';

// Presentation data
let presentationData = {
    title: '',
    slides: [],
    style: 'professional',
    totalSlides: 0,
    currentSlide: 0,
    language: 'english'
};

// Initialize Reveal.js
let deck;

// Canva MCP Integration
let canvaMcpAvailable = false;

// Initialize the presentation when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Check for Canva MCP availability
    checkCanvaMcpAvailability();
    
    // Initialize Reveal with the configuration
    deck = new Reveal({
        controls: false,
        progress: false,
        center: false,
        hash: false,
        transition: 'slide',
        backgroundTransition: 'fade',
        // Disable automatic navigation because we'll handle it
        keyboard: false,
        touch: false,
        disableLayout: true,
        embedded: true,
        margin: 0.1,
        width: 960,
        height: 540
    });
    
    // Initialize the deck
    deck.initialize();
    
    // Setup event listeners
    setupEventListeners();
});

// Check if Canva MCP integration is available
function checkCanvaMcpAvailability() {
    // This function would attempt to detect if the Canva MCP integration is available
    // In a real implementation, this might involve:
    // 1. Checking for a global object injected by the MCP client
    // 2. Making a test call to the MCP server
    // 3. Looking for specific localStorage flags
    
    try {
        // For demo purposes, we'll check if running in an MCP-enabled environment
        // This is a simplified check - in a real implementation, we would make an actual test call
        if (window.canvaMcp || window.cursorMcp || window.claudeMcp) {
            console.log('MCP client detected, Canva integration might be available');
            canvaMcpAvailable = true;
            
            // Update UI to reflect Canva availability
            const exportPPTXBtn = document.getElementById('exportPPTX');
            if (exportPPTXBtn) {
                exportPPTXBtn.classList.add('canva-available');
            }
        } else {
            console.log('No MCP client detected, Canva integration will show setup instructions');
        }
    } catch (error) {
        console.error('Error checking for Canva MCP availability:', error);
    }
}

// Setup all event listeners
function setupEventListeners() {
    // Generate button click handler
    generateBtn.addEventListener('click', handleGenerateClick);
    
    // Navigation buttons
    previousSlideBtn.addEventListener('click', goToPreviousSlide);
    nextSlideBtn.addEventListener('click', goToNextSlide);
    
    // Fullscreen button
    fullscreenBtn.addEventListener('click', toggleFullscreen);
    
    // Fullscreen control buttons
    fsPreBtn.addEventListener('click', goToPreviousSlide);
    fsNextBtn.addEventListener('click', goToNextSlide);
    fsExitBtn.addEventListener('click', exitFullscreen);
    
    // Export buttons
    exportBtn.addEventListener('click', () => {
        exportModal.style.display = 'flex';
    });
    
    closeModal.addEventListener('click', () => {
        exportModal.style.display = 'none';
    });
    
    // Export file formats
    exportHTMLBtn.addEventListener('click', exportToHTML);
    exportPDFBtn.addEventListener('click', exportToPDF);
    exportPPTXBtn.addEventListener('click', exportToPPTX);
    exportStandardPPTBtn.addEventListener('click', exportStandardPPT);
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === exportModal) {
            exportModal.style.display = 'none';
        }
    });
    
    // Listen for fullscreen changes
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    
    // Listen for keyboard navigation
    document.addEventListener('keydown', handleKeyDown);
    
    // Update presentation style dropdown appearance and preview when changed
    const styleDropdown = document.getElementById('presentationStyle');
    const stylePreview = document.getElementById('stylePreview');
    
    styleDropdown.addEventListener('change', function() {
        // Update dropdown attribute for CSS styling
        this.setAttribute('value', this.value);
        
        // Update style preview
        stylePreview.className = 'style-preview ' + this.value;
    });
    
    // Initialize the presentation style dropdown with the current value
    styleDropdown.setAttribute('value', styleDropdown.value);
    stylePreview.className = 'style-preview ' + styleDropdown.value;
    
    // Update language dropdown appearance and preview when changed
    const langDropdown = document.getElementById('outputLanguage');
    const langPreview = document.getElementById('langPreview');
    
    langDropdown.addEventListener('change', function() {
        // Update dropdown attribute for CSS styling
        this.setAttribute('value', this.value);
        
        // Update language preview
        langPreview.className = 'lang-preview ' + this.value;
    });
    
    // Initialize the language dropdown with the current value
    langDropdown.setAttribute('value', langDropdown.value);
    langPreview.className = 'lang-preview ' + langDropdown.value;
}

// Handle generate button click
async function handleGenerateClick() {
    const title = document.getElementById('presentationTitle').value.trim();
    const topic = document.getElementById('presentationTopic').value.trim();
    const numSlides = document.getElementById('numSlides').value;
    const style = document.getElementById('presentationStyle').value;
    const language = document.getElementById('outputLanguage').value;
    
    // Validate inputs
    if (!title || !topic) {
        alert('Please enter both a title and topic for your presentation.');
        return;
    }
    
    // Show loading state
    loaderContainer.style.display = 'flex';
    presentationContainer.style.display = 'none';
    generateBtn.disabled = true;
    
    try {
        // Generate presentation content
        const slides = await generatePresentationContent(title, topic, numSlides, style, language);
        
        // Update presentation data
        presentationData = {
            title,
            slides,
            style,
            totalSlides: slides.length,
            currentSlide: 0,
            language
        };
        
        // Render the slides
        renderSlides();
        
        // Show presentation container
        loaderContainer.style.display = 'none';
        presentationContainer.style.display = 'flex';
        
        // Update the slide counter
        updateSlideCounter(1, presentationData.totalSlides);
        
        // Enable navigation buttons if there are multiple slides
        previousSlideBtn.disabled = true; // First slide, so previous is disabled
        nextSlideBtn.disabled = presentationData.totalSlides <= 1;
        
    } catch (error) {
        console.error('Error generating presentation:', error);
        alert('There was an error generating your presentation. Please try again.');
        
        // Reset loading state
        loaderContainer.style.display = 'none';
        generateBtn.disabled = false;
    }
}

// Generate image for slide content
async function generateImageForSlide(slideContent, slideType, slideIndex) {
    try {
        // Extract text from the HTML content
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = slideContent;
        
        // Get all text content from headings and paragraphs
        const headings = Array.from(tempDiv.querySelectorAll('h1, h2, h3')).map(h => h.textContent);
        const paragraphs = Array.from(tempDiv.querySelectorAll('p')).map(p => p.textContent);
        
        // Create a prompt based on the slide content
        let prompt;
        
        if (slideType === 'title') {
            // For title slides, create an abstract representation
            prompt = `A professional, minimalist abstract graphic representing "${headings.join(', ')}". High-quality, suitable for presentation cover slide, clean design.`;
        } else if (slideType === 'conclusion') {
            // For conclusion slides, create a summarizing image
            prompt = `A conceptual illustration summarizing "${headings.join(', ')}". Professional, clean style for business presentation conclusion.`;
        } else {
            // For content slides, create relevant, specific imagery
            prompt = `A conceptual illustration about "${headings.join(', ')}". ${paragraphs.join(' ')}. Professional, detailed, suitable for business presentation.`;
        }
        
        // Determine resolution based on slide layout (index % 3)
        let resolution;
        if (slideType === 'title' || slideType === 'conclusion') {
            resolution = "1024x576"; // 16:9 landscape for title/conclusion slides
        } else if (slideIndex % 3 === 0) {
            resolution = "576x1024"; // Portrait for left-accent slides
        } else if (slideIndex % 3 === 1) {
            resolution = "576x1024"; // Portrait for right-accent slides
        } else {
            resolution = "1024x576"; // Landscape for top-accent slides
        }
        
        // Prepare the request data
        const requestData = {
            model_name: imageApiModel,
            prompt: prompt,
            enable_refiner: "false",
            negative_prompt: "text, watermark, signature, blurry, distorted, low quality, low resolution",
            strength: "0.8",
            steps: "30",
            cfg_scale: "7",
            resolution: resolution,
            backend: "auto"
        };
        
        console.log(`Generating image for slide ${slideIndex + 1} with prompt: ${prompt}`);
        
        // Make the API request
        const response = await fetch(imageApiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(requestData)
        });
        
        if (!response.ok) {
            throw new Error(`Image API request failed with status ${response.status}`);
        }
        
        const data = await response.json();
        
        // Return the image URL from the response
        if (data && data.images && data.images.length > 0) {
            return data.images[0];
        } else {
            throw new Error('No image received from API');
        }
    } catch (error) {
        console.error('Error generating image:', error);
        // Return null if image generation fails - will use placeholder instead
        return null;
    }
}

// Generate supplementary SVG for slide decoration
function generateSVGDecoration(slideType, slideIndex, style) {
    // Choose an SVG pattern based on slide type and index
    let svgData;
    
    if (slideType === 'title') {
        // Decorative circles for title slides
        svgData = `
            <svg width="120" height="120" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                <circle cx="60" cy="60" r="40" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                <circle cx="60" cy="60" r="30" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                <circle cx="60" cy="60" r="20" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                <circle cx="60" cy="60" r="10" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
            </svg>
        `;
    } else if (slideType === 'conclusion') {
        // Connected nodes for conclusion slides
        svgData = `
            <svg width="120" height="120" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
                <line x1="20" y1="30" x2="60" y2="60" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                <line x1="60" y1="60" x2="100" y2="90" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                <line x1="60" y1="60" x2="100" y2="30" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                <line x1="60" y1="60" x2="20" y2="90" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                <circle cx="60" cy="60" r="10" fill="rgba(255,255,255,0.1)" />
                <circle cx="20" cy="30" r="6" fill="rgba(255,255,255,0.1)" />
                <circle cx="100" cy="90" r="6" fill="rgba(255,255,255,0.1)" />
                <circle cx="100" cy="30" r="6" fill="rgba(255,255,255,0.1)" />
                <circle cx="20" cy="90" r="6" fill="rgba(255,255,255,0.1)" />
            </svg>
        `;
    } else {
        // Content slide SVGs based on index and style
        if (slideIndex % 3 === 0) {
            // Vertical line pattern for left-accent slides
            svgData = `
                <svg width="40" height="120" viewBox="0 0 40 120" xmlns="http://www.w3.org/2000/svg">
                    <line x1="10" y1="0" x2="10" y2="120" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                    <line x1="20" y1="0" x2="20" y2="120" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                    <line x1="30" y1="0" x2="30" y2="120" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                </svg>
            `;
        } else if (slideIndex % 3 === 1) {
            // Horizontal pattern for right-accent slides
            svgData = `
                <svg width="120" height="40" viewBox="0 0 120 40" xmlns="http://www.w3.org/2000/svg">
                    <line x1="0" y1="10" x2="120" y2="10" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                    <line x1="0" y1="20" x2="120" y2="20" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                    <line x1="0" y1="30" x2="120" y2="30" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
                </svg>
            `;
        } else {
            // Grid pattern for top-accent slides
            svgData = `
                <svg width="120" height="120" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
                    <line x1="0" y1="30" x2="120" y2="30" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
                    <line x1="0" y1="60" x2="120" y2="60" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
                    <line x1="0" y1="90" x2="120" y2="90" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
                    <line x1="30" y1="0" x2="30" y2="120" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
                    <line x1="60" y1="0" x2="60" y2="120" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
                    <line x1="90" y1="0" x2="90" y2="120" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
                </svg>
            `;
        }
    }
    
    // Create a data URL from the SVG
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}`;
}

// Generate presentation content using DeepSeek API
async function generatePresentationContent(title, topic, numSlides, style, language) {
    try {
        // Get language configuration
        const langConfig = getLanguageConfig(language);
        
        // Create a comprehensive prompt for DeepSeek to generate the entire presentation
        const prompt = `
        Create a visually stunning and professional presentation on "${title}" about "${topic}".
        
        The presentation should have ${numSlides} slides in total and follow a "${style}" visual style.
        
        Please generate the presentation in ${langConfig.language || language} language.
        
        For each slide, provide:
        1. The slide content with proper HTML formatting
        2. Use <h1>, <h2>, <h3> tags for headings
        3. Use <ul>, <ol>, <li> for lists
        4. Use <p> tags for paragraphs
        5. Include suggestions for visuals/images that would enhance the content
        
        The presentation should include the following sections:
        - Title slide with the presentation title, presenter name, and date
        - Overview/agenda slide
        - Introduction to the topic
        - Main content slides (covering key points, data, methods, etc.)
        - Conclusion slide summarizing key takeaways
        
        Make the presentation engaging, informative, and visually appealing.
        
        IMPORTANT: Format your response as a valid JSON array where each object represents a slide with these properties:
        - type: the slide type (title, section, content, conclusion, etc.)
        - content: the complete HTML content for the slide
        
        Example format:
        [
          {
            "type": "title",
            "content": "<h1>Presentation Title</h1><h3>Presenter Name</h3><p>Date</p>"
          },
          {
            "type": "section",
            "content": "<h2>Overview</h2><ul><li>Point 1</li><li>Point 2</li></ul>"
          }
        ]
        
        ONLY return the JSON array with no additional text or explanation.
        `;
        
        // Call the DeepSeek API
        const response = await callDeepSeekAPI(prompt, numSlides * 1000);
        
        // Parse the response to get slides
        let slidesData;
        try {
            // Extract JSON array from response
            const jsonMatch = response.match(/\[\s*\{[\s\S]*\}\s*\]/);
            if (jsonMatch) {
                slidesData = JSON.parse(jsonMatch[0]);
            } else {
                slidesData = JSON.parse(response);
            }
        } catch (error) {
            console.error('Error parsing API response:', error);
            console.log('Raw response:', response);
            
            // Fallback to mock slides if parsing fails
            return generateMockSlides(title, topic, numSlides, style, language);
        }
        
        // If we got valid slide data, enhance it
        if (Array.isArray(slidesData) && slidesData.length > 0) {
            // First, enhance the design of the slides
            const enhancedSlides = enhanceSlideDesign(slidesData, style);
            
            // Now, generate images for each slide and update the content
            const slidesWithImages = await Promise.all(enhancedSlides.map(async (slide, index) => {
                // Only add images to certain slides to avoid too many API calls
                if (index === 0 || // Title slide
                    index === enhancedSlides.length - 1 || // Conclusion slide
                    index % 2 === 1) { // Every other content slide
                    
                    try {
                        // Generate an image for this slide
                        const imageUrl = await generateImageForSlide(slide.content, slide.type, index);
                        
                        // Generate supplementary SVG decoration
                        const svgUrl = generateSVGDecoration(slide.type, index, style);
                        
                        // If we got an image, add it to the slide content
                        if (imageUrl) {
                            // Extract the existing content from the enhanced slide
                            const tempDiv = document.createElement('div');
                            tempDiv.innerHTML = slide.content;
                            
                            // Get the enhanced-slide div
                            const enhancedSlideDiv = tempDiv.querySelector('.enhanced-slide');
                            
                            if (enhancedSlideDiv) {
                                // Create image container elements
                                const imageContainer = document.createElement('div');
                                imageContainer.className = 'slide-image-container';
                                
                                // Set appropriate styles based on slide type and index
                                if (slide.type === 'title') {
                                    imageContainer.style = 'position: absolute; width: 100%; height: 100%; top: 0; left: 0; opacity: 0.1; z-index: -1; background-size: cover; background-position: center;';
                                    imageContainer.innerHTML = `
                                        <img src="${imageUrl}" alt="Background image" style="width: 100%; height: 100%; object-fit: cover; filter: blur(8px);">
                                        <div class="svg-decoration" style="position: absolute; bottom: 20px; right: 20px; width: 120px; height: 120px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                                    `;
                                } else if (slide.type === 'conclusion') {
                                    imageContainer.style = 'position: absolute; width: 100%; height: 100%; top: 0; left: 0; opacity: 0.15; z-index: -1; background-size: cover; background-position: center;';
                                    imageContainer.innerHTML = `
                                        <img src="${imageUrl}" alt="Background image" style="width: 100%; height: 100%; object-fit: cover; filter: blur(5px);">
                                        <div class="svg-decoration" style="position: absolute; top: 20px; left: 20px; width: 120px; height: 120px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                                    `;
                                } else if (index % 3 === 0) {
                                    // Left accent layout - image on right
                                    imageContainer.style = 'position: absolute; top: 50%; right: 5%; transform: translateY(-50%); width: 45%; border-radius: 8px; overflow: hidden; box-shadow: 0 5px 15px rgba(0,0,0,0.3);';
                                    imageContainer.innerHTML = `
                                        <img src="${imageUrl}" alt="Slide image" style="width: 100%; height: auto; display: block;">
                                        <div class="svg-decoration" style="position: absolute; bottom: 10px; right: 10px; width: 40px; height: 120px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                                    `;
                                } else if (index % 3 === 1) {
                                    // Right accent layout - image on left
                                    imageContainer.style = 'position: absolute; top: 50%; left: 5%; transform: translateY(-50%); width: 45%; border-radius: 8px; overflow: hidden; box-shadow: 0 5px 15px rgba(0,0,0,0.3);';
                                    imageContainer.innerHTML = `
                                        <img src="${imageUrl}" alt="Slide image" style="width: 100%; height: auto; display: block;">
                                        <div class="svg-decoration" style="position: absolute; bottom: 10px; left: 10px; width: 120px; height: 40px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                                    `;
                                } else {
                                    // Top accent layout - image below content
                                    imageContainer.style = 'position: absolute; bottom: 10%; left: 50%; transform: translateX(-50%); width: 70%; border-radius: 8px; overflow: hidden; box-shadow: 0 5px 15px rgba(0,0,0,0.3);';
                                    imageContainer.innerHTML = `
                                        <img src="${imageUrl}" alt="Slide image" style="width: 100%; height: auto; display: block;">
                                        <div class="svg-decoration" style="position: absolute; bottom: 10px; right: 10px; width: 120px; height: 120px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                                    `;
                                }
                                
                                // Add the image container to the enhanced slide
                                enhancedSlideDiv.appendChild(imageContainer);
                                
                                // Update the slide content with the new enhanced content
                                slide.content = tempDiv.innerHTML;
                            }
                        }
                    } catch (error) {
                        console.error(`Error adding image to slide ${index}:`, error);
                        // Continue without image if there's an error
                    }
                }
                
                return slide;
            }));
            
            return slidesWithImages;
        } else {
            // Fallback to mock slides if the response format is incorrect
            return generateMockSlides(title, topic, numSlides, style, language);
        }
    } catch (error) {
        console.error('Error generating presentation content:', error);
        // Fallback to mock slides if API call fails
        return generateMockSlides(title, topic, numSlides, style, language);
    }
}

// Call DeepSeek API
async function callDeepSeekAPI(prompt, maxTokens = 8000) {
    try {
        const response = await fetch(apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: apiModel,
                messages: [{
                    role: "user",
                    content: prompt
                }],
                max_tokens: maxTokens,
                temperature: 0.7,
                top_p: 0.9,
                stream: false
            })
        });
        
        if (!response.ok) {
            throw new Error(`API request failed with status ${response.status}`);
        }
        
        const data = await response.json();
        return data.choices[0].message.content;
    } catch (error) {
        console.error('Error calling DeepSeek API:', error);
        throw error;
    }
}

// Generate mock slides for development/testing
async function generateMockSlides(title, topic, numSlides, style, language) {
    try {
        const slides = [];
        const langConfig = getLanguageConfig(language);
        
        // Add title slide
        const titleSlide = {
            type: 'title',
            content: `<h1>${title}</h1>
                      <h3>${langConfig.presentedBy}: Your Name</h3>
                      <p>${new Date().toLocaleDateString(langConfig.locale)}</p>`
        };
        
        // Add topic intro slide
        const introSlide = {
            type: 'section',
            content: `<h2>${langConfig.overview}</h2>
                      <ul>
                          <li>${langConfig.introduction}</li>
                          <li>${langConfig.keyPoints}</li>
                          <li>${langConfig.methods}</li>
                          <li>${langConfig.results}</li>
                          <li>${langConfig.conclusion}</li>
                      </ul>`
        };
        
        // Add content slides based on the style and topic
        const topics = generateTopics(topic, numSlides - 3, language);
        
        const contentSlides = topics.map(t => ({
            type: 'content',
            content: `<h2>${t.title}</h2>
                      <div class="content-columns">
                          <div class="content-text">
                              ${t.content}
                          </div>
                          ${t.image ? `<div class="content-image"><img src="${t.image}" alt="${t.title}"></div>` : ''}
                      </div>`
        }));
        
        // Add conclusion slide
        const conclusionSlide = {
            type: 'conclusion',
            content: `<h2>${langConfig.conclusion}</h2>
                      <ul>
                          <li>${langConfig.summary1}</li>
                          <li>${langConfig.summary2}</li>
                          <li>${langConfig.summary3}</li>
                      </ul>
                      <div class="conclusion-note">
                          <p>${langConfig.thankYou}</p>
                      </div>`
        };
        
        // Combine all slides
        slides.push(titleSlide);
        slides.push(introSlide);
        slides.push(...contentSlides);
        slides.push(conclusionSlide);
        
        // First, enhance the design of the slides
        const enhancedSlides = enhanceSlideDesign(slides, style);
            
        // Try to generate images for the title and conclusion slides at minimum
        try {
            // Title slide image
            const titleImageUrl = await generateImageForSlide(titleSlide.content, 'title', 0);
            if (titleImageUrl) {
                const svgUrl = generateSVGDecoration('title', 0, style);
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = enhancedSlides[0].content;
                const enhancedSlideDiv = tempDiv.querySelector('.enhanced-slide');
                
                if (enhancedSlideDiv) {
                    const imageContainer = document.createElement('div');
                    imageContainer.className = 'slide-image-container';
                    imageContainer.style = 'position: absolute; width: 100%; height: 100%; top: 0; left: 0; opacity: 0.1; z-index: -1; background-size: cover; background-position: center;';
                    imageContainer.innerHTML = `
                        <img src="${titleImageUrl}" alt="Background image" style="width: 100%; height: 100%; object-fit: cover; filter: blur(8px);">
                        <div class="svg-decoration" style="position: absolute; bottom: 20px; right: 20px; width: 120px; height: 120px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                    `;
                    enhancedSlideDiv.appendChild(imageContainer);
                    enhancedSlides[0].content = tempDiv.innerHTML;
                }
            }
            
            // Conclusion slide image
            const conclusionIndex = enhancedSlides.length - 1;
            const conclusionImageUrl = await generateImageForSlide(conclusionSlide.content, 'conclusion', conclusionIndex);
            if (conclusionImageUrl) {
                const svgUrl = generateSVGDecoration('conclusion', conclusionIndex, style);
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = enhancedSlides[conclusionIndex].content;
                const enhancedSlideDiv = tempDiv.querySelector('.enhanced-slide');
                
                if (enhancedSlideDiv) {
                    const imageContainer = document.createElement('div');
                    imageContainer.className = 'slide-image-container';
                    imageContainer.style = 'position: absolute; width: 100%; height: 100%; top: 0; left: 0; opacity: 0.15; z-index: -1; background-size: cover; background-position: center;';
                    imageContainer.innerHTML = `
                        <img src="${conclusionImageUrl}" alt="Background image" style="width: 100%; height: 100%; object-fit: cover; filter: blur(5px);">
                        <div class="svg-decoration" style="position: absolute; top: 20px; left: 20px; width: 120px; height: 120px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                    `;
                    enhancedSlideDiv.appendChild(imageContainer);
                    enhancedSlides[conclusionIndex].content = tempDiv.innerHTML;
                }
            }
            
            // Try to add images to a few content slides if possible
            const contentIndicesToAddImages = [2, Math.min(4, enhancedSlides.length - 2)]; // First and second content slides
            
            for (const index of contentIndicesToAddImages) {
                if (index >= enhancedSlides.length) continue;
                
                const slide = enhancedSlides[index];
                const imageUrl = await generateImageForSlide(slide.content, 'content', index);
                
                if (imageUrl) {
                    const svgUrl = generateSVGDecoration('content', index, style);
                    const tempDiv = document.createElement('div');
                    tempDiv.innerHTML = slide.content;
                    const enhancedSlideDiv = tempDiv.querySelector('.enhanced-slide');
                    
                    if (enhancedSlideDiv) {
                        const imageContainer = document.createElement('div');
                        imageContainer.className = 'slide-image-container';
                        
                        if (index % 3 === 0) {
                            imageContainer.style = 'position: absolute; top: 50%; right: 5%; transform: translateY(-50%); width: 45%; border-radius: 8px; overflow: hidden; box-shadow: 0 5px 15px rgba(0,0,0,0.3);';
                            imageContainer.innerHTML = `
                                <img src="${imageUrl}" alt="Slide image" style="width: 100%; height: auto; display: block;">
                                <div class="svg-decoration" style="position: absolute; bottom: 10px; right: 10px; width: 40px; height: 120px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                            `;
                        } else if (index % 3 === 1) {
                            imageContainer.style = 'position: absolute; top: 50%; left: 5%; transform: translateY(-50%); width: 45%; border-radius: 8px; overflow: hidden; box-shadow: 0 5px 15px rgba(0,0,0,0.3);';
                            imageContainer.innerHTML = `
                                <img src="${imageUrl}" alt="Slide image" style="width: 100%; height: auto; display: block;">
                                <div class="svg-decoration" style="position: absolute; bottom: 10px; left: 10px; width: 120px; height: 40px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                            `;
                        } else {
                            imageContainer.style = 'position: absolute; bottom: 10%; left: 50%; transform: translateX(-50%); width: 70%; border-radius: 8px; overflow: hidden; box-shadow: 0 5px 15px rgba(0,0,0,0.3);';
                            imageContainer.innerHTML = `
                                <img src="${imageUrl}" alt="Slide image" style="width: 100%; height: auto; display: block;">
                                <div class="svg-decoration" style="position: absolute; bottom: 10px; right: 10px; width: 120px; height: 120px; background-image: url('${svgUrl}'); background-size: contain; background-repeat: no-repeat;"></div>
                            `;
                        }
                        
                        enhancedSlideDiv.appendChild(imageContainer);
                        slide.content = tempDiv.innerHTML;
                    }
                }
            }
        } catch (error) {
            console.error('Error adding images to mock slides:', error);
            // Continue without images if there's an error
        }
        
        return enhancedSlides;
    } catch (error) {
        console.error('Error in generateMockSlides:', error);
        // Fallback to basic slides with no images
        const slides = [];
        const langConfig = getLanguageConfig(language);
        
        // Add title slide
        slides.push({
            type: 'title',
            content: `<h1>${title}</h1>
                      <h3>${langConfig.presentedBy}: Your Name</h3>
                      <p>${new Date().toLocaleDateString(langConfig.locale)}</p>`
        });
        
        // Add topic intro slide
        slides.push({
            type: 'section',
            content: `<h2>${langConfig.overview}</h2>
                      <ul>
                          <li>${langConfig.introduction}</li>
                          <li>${langConfig.keyPoints}</li>
                          <li>${langConfig.methods}</li>
                          <li>${langConfig.results}</li>
                          <li>${langConfig.conclusion}</li>
                      </ul>`
        });
        
        // Add content slides based on the style and topic
        const topics = generateTopics(topic, numSlides - 3, language);
        
        topics.forEach(t => {
            slides.push({
                type: 'content',
                content: `<h2>${t.title}</h2>
                          <div class="content-columns">
                              <div class="content-text">
                                  ${t.content}
                              </div>
                              ${t.image ? `<div class="content-image"><img src="${t.image}" alt="${t.title}"></div>` : ''}
                          </div>`
            });
        });
        
        // Add conclusion slide
        slides.push({
            type: 'conclusion',
            content: `<h2>${langConfig.conclusion}</h2>
                      <ul>
                          <li>${langConfig.summary1}</li>
                          <li>${langConfig.summary2}</li>
                          <li>${langConfig.summary3}</li>
                      </ul>
                      <div class="conclusion-note">
                          <p>${langConfig.thankYou}</p>
                      </div>`
        });
        
        return enhanceSlideDesign(slides, style);
    }
}

// Generate mock topic content
function generateTopics(mainTopic, count, language) {
    const langConfig = getLanguageConfig(language);
    const topics = [];
    
    const subtopics = [
        { 
            title: `${langConfig.introduction} - ${mainTopic}`, 
            content: `<p>${langConfig.lorem1}</p>
                      <ul>
                          <li>${langConfig.point1}</li>
                          <li>${langConfig.point2}</li>
                          <li>${langConfig.point3}</li>
                      </ul>`,
            image: 'https://source.unsplash.com/random/800x600/?chart'
        },
        { 
            title: `${langConfig.keyPoints}`, 
            content: `<p>${langConfig.lorem2}</p>
                      <ul>
                          <li>${langConfig.detail1}</li>
                          <li>${langConfig.detail2}</li>
                          <li>${langConfig.detail3}</li>
                          <li>${langConfig.detail4}</li>
                      </ul>`
        },
        { 
            title: `${langConfig.methods}`, 
            content: `<p>${langConfig.lorem3}</p>
                      <ol>
                          <li>${langConfig.step1}</li>
                          <li>${langConfig.step2}</li>
                          <li>${langConfig.step3}</li>
                      </ol>`,
            image: 'https://source.unsplash.com/random/800x600/?process'
        },
        { 
            title: `${langConfig.results}`, 
            content: `<p>${langConfig.lorem4}</p>
                      <ul>
                          <li>${langConfig.finding1}</li>
                          <li>${langConfig.finding2}</li>
                          <li>${langConfig.finding3}</li>
                      </ul>`,
            image: 'https://source.unsplash.com/random/800x600/?data'
        },
        { 
            title: `${langConfig.discussion}`, 
            content: `<p>${langConfig.lorem5}</p>
                      <ul>
                          <li>${langConfig.insight1}</li>
                          <li>${langConfig.insight2}</li>
                          <li>${langConfig.insight3}</li>
                      </ul>`
        }
    ];
    
    // Ensure we don't try to create more slides than we have subtopics
    const actualCount = Math.min(count, subtopics.length);
    
    for (let i = 0; i < actualCount; i++) {
        topics.push(subtopics[i]);
    }
    
    return topics;
}

// Language configurations
function getLanguageConfig(language) {
    const configs = {
        english: {
            locale: 'en-US',
            language: 'English',
            presentedBy: 'Presented by',
            overview: 'Overview',
            introduction: 'Introduction',
            keyPoints: 'Key Points',
            methods: 'Methods',
            results: 'Results',
            discussion: 'Discussion',
            conclusion: 'Conclusion',
            thankYou: 'Thank you for your attention!',
            summary1: 'We have covered the main aspects of the topic',
            summary2: 'The key findings support our initial hypothesis',
            summary3: 'Future research will focus on expanding these results',
            lorem1: 'This presentation explores the fundamental aspects of the topic and its significance in the current context.',
            lorem2: 'There are several important aspects to consider when examining this topic in depth.',
            lorem3: 'Our approach involved a comprehensive methodology to ensure accurate and reliable results.',
            lorem4: 'The analysis revealed several interesting patterns and insights worth highlighting.',
            lorem5: 'These findings have important implications for both theory and practice in this field.',
            point1: 'Background and context',
            point2: 'Significance and relevance',
            point3: 'Goals and objectives',
            detail1: 'Understanding the core concepts',
            detail2: 'Identifying the main challenges',
            detail3: 'Exploring potential solutions',
            detail4: 'Considering alternative approaches',
            step1: 'Data collection and preparation',
            step2: 'Analysis techniques applied',
            step3: 'Validation procedures',
            finding1: 'Primary outcome measurements',
            finding2: 'Statistical significance',
            finding3: 'Comparative analysis',
            insight1: 'Interpretation of results',
            insight2: 'Practical applications',
            insight3: 'Limitations and considerations'
        },
        indonesia: {
            locale: 'id-ID',
            language: 'Bahasa Indonesia',
            presentedBy: 'Dipresentasikan oleh',
            overview: 'Ikhtisar',
            introduction: 'Pendahuluan',
            keyPoints: 'Poin Utama',
            methods: 'Metode',
            results: 'Hasil',
            discussion: 'Diskusi',
            conclusion: 'Kesimpulan',
            thankYou: 'Terima kasih atas perhatiannya!',
            summary1: 'Kita telah membahas aspek-aspek utama dari topik ini',
            summary2: 'Temuan utama mendukung hipotesis awal kita',
            summary3: 'Penelitian selanjutnya akan fokus pada pengembangan hasil ini',
            lorem1: 'Presentasi ini mengeksplorasi aspek-aspek mendasar dari topik dan signifikansinya dalam konteks saat ini.',
            lorem2: 'Ada beberapa aspek penting yang perlu dipertimbangkan ketika memeriksa topik ini secara mendalam.',
            lorem3: 'Pendekatan kami melibatkan metodologi komprehensif untuk memastikan hasil yang akurat dan dapat diandalkan.',
            lorem4: 'Analisis mengungkapkan beberapa pola dan wawasan menarik yang perlu disorot.',
            lorem5: 'Temuan ini memiliki implikasi penting bagi teori dan praktik di bidang ini.',
            point1: 'Latar belakang dan konteks',
            point2: 'Signifikansi dan relevansi',
            point3: 'Tujuan dan sasaran',
            detail1: 'Memahami konsep inti',
            detail2: 'Mengidentifikasi tantangan utama',
            detail3: 'Mengeksplorasi solusi potensial',
            detail4: 'Mempertimbangkan pendekatan alternatif',
            step1: 'Pengumpulan dan persiapan data',
            step2: 'Teknik analisis yang diterapkan',
            step3: 'Prosedur validasi',
            finding1: 'Pengukuran hasil utama',
            finding2: 'Signifikansi statistik',
            finding3: 'Analisis komparatif',
            insight1: 'Interpretasi hasil',
            insight2: 'Aplikasi praktis',
            insight3: 'Batasan dan pertimbangan'
        },
        japanese: {
            locale: 'ja-JP',
            language: 'Japanese',
            presentedBy: '発表者',
            overview: '概要',
            introduction: '序論',
            keyPoints: '重要ポイント',
            methods: '方法',
            results: '結果',
            discussion: '考察',
            conclusion: '結論',
            thankYou: 'ご清聴ありがとうございました！',
            summary1: '主要な側面について説明しました',
            summary2: '主な調査結果は当初の仮説を支持しています',
            summary3: '今後の研究はこれらの結果を拡張することに焦点を当てます',
            lorem1: 'このプレゼンテーションでは、トピックの基本的な側面と現在の文脈での重要性を探ります。',
            lorem2: 'このトピックを深く検討する際に考慮すべき重要な側面がいくつかあります。',
            lorem3: '私たちのアプローチは、正確で信頼性の高い結果を確保するための包括的な方法論を含みました。',
            lorem4: '分析により、注目に値するいくつかの興味深いパターンと洞察が明らかになりました。',
            lorem5: 'これらの調査結果は、この分野の理論と実践の両方にとって重要な意味を持ちます。',
            point1: '背景と文脈',
            point2: '意義と関連性',
            point3: '目標と目的',
            detail1: '核心概念の理解',
            detail2: '主な課題の特定',
            detail3: '潜在的な解決策の探索',
            detail4: '代替アプローチの検討',
            step1: 'データ収集と準備',
            step2: '適用された分析手法',
            step3: '検証手順',
            finding1: '主要な結果測定',
            finding2: '統計的有意性',
            finding3: '比較分析',
            insight1: '結果の解釈',
            insight2: '実用的応用',
            insight3: '制限と考慮事項'
        }
    };
    
    return configs[language] || configs.english;
}

// Render slides to the presentation container
function renderSlides() {
    // Clear the slides container
    slidesContainer.innerHTML = '';
    
    // Add the theme class to the slide deck based on style
    deck.getRevealElement().className = `reveal theme-${presentationData.style}`;
    
    // Add all slides to the container
    presentationData.slides.forEach(slide => {
        const section = document.createElement('section');
        section.className = `slide slide-${slide.type}`;
        section.innerHTML = slide.content;
        slidesContainer.appendChild(section);
    });
    
    // Reinitialize Reveal.js
    deck.sync();
    deck.slide(0, 0, 0);
    
    // Set the current slide to the first one
    presentationData.currentSlide = 0;
    
    // Force a layout recalculation
    window.dispatchEvent(new Event('resize'));
}

// Update the slide counter text
function updateSlideCounter(current, total) {
    slideCounter.textContent = `Slide ${current} of ${total}`;
    fsSlideCounter.textContent = `Slide ${current} of ${total}`;
}

// Navigation functions
function goToNextSlide() {
    if (presentationData.currentSlide < presentationData.totalSlides - 1) {
        presentationData.currentSlide++;
        deck.slide(presentationData.currentSlide);
        
        // Update counter and buttons
        updateSlideCounter(presentationData.currentSlide + 1, presentationData.totalSlides);
        previousSlideBtn.disabled = false;
        fsPreBtn.disabled = false;
        
        nextSlideBtn.disabled = presentationData.currentSlide >= presentationData.totalSlides - 1;
        fsNextBtn.disabled = presentationData.currentSlide >= presentationData.totalSlides - 1;
    }
}

function goToPreviousSlide() {
    if (presentationData.currentSlide > 0) {
        presentationData.currentSlide--;
        deck.slide(presentationData.currentSlide);
        
        // Update counter and buttons
        updateSlideCounter(presentationData.currentSlide + 1, presentationData.totalSlides);
        
        previousSlideBtn.disabled = presentationData.currentSlide <= 0;
        fsPreBtn.disabled = presentationData.currentSlide <= 0;
        
        nextSlideBtn.disabled = false;
        fsNextBtn.disabled = false;
    }
}

// Fullscreen toggle
function toggleFullscreen() {
    const presentationStage = document.getElementById('presentationStage');
    
    if (!document.fullscreenElement) {
        if (presentationStage.requestFullscreen) {
            presentationStage.requestFullscreen();
        } else if (presentationStage.webkitRequestFullscreen) {
            presentationStage.webkitRequestFullscreen();
        } else if (presentationStage.msRequestFullscreen) {
            presentationStage.msRequestFullscreen();
        }
        fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
    } else {
        exitFullscreen();
    }
}

// Exit fullscreen
function exitFullscreen() {
    if (document.exitFullscreen) {
        document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
    } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
    }
    fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
}

// Handle fullscreen change event
function handleFullscreenChange() {
    const presentationStage = document.getElementById('presentationStage');
    
    if (document.fullscreenElement || 
        document.webkitFullscreenElement || 
        document.mozFullScreenElement || 
        document.msFullscreenElement) {
        
        // Add class to show fullscreen controls
        presentationStage.classList.add('is-fullscreen');
        fullscreenControls.classList.add('is-fullscreen');
        updateFullscreenCounter();
    } else {
        // Remove class to hide fullscreen controls
        presentationStage.classList.remove('is-fullscreen');
        fullscreenControls.classList.remove('is-fullscreen');
        fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
    }
}

// Update the fullscreen slide counter
function updateFullscreenCounter() {
    if (presentationData.totalSlides > 0) {
        fsSlideCounter.textContent = `Slide ${presentationData.currentSlide + 1} of ${presentationData.totalSlides}`;
    }
}

// Handle keyboard navigation
function handleKeyDown(event) {
    // Only handle keyboard navigation when in fullscreen
    if (document.fullscreenElement || 
        document.webkitFullscreenElement || 
        document.mozFullScreenElement || 
        document.msFullscreenElement) {
        
        switch (event.key) {
            case 'ArrowRight':
            case 'Space':
            case 'PageDown':
                goToNextSlide();
                event.preventDefault();
                break;
            case 'ArrowLeft':
            case 'Backspace':
            case 'PageUp':
                goToPreviousSlide();
                event.preventDefault();
                break;
            case 'Escape': // Escape is already handled by the browser for exiting fullscreen
                break;
        }
    }
}

// Export functions
function exportToHTML() {
    // Create a standalone HTML file of the presentation
    const langConfig = getLanguageConfig(presentationData.language);
    
    // Prepare the HTML content with all the necessary styles and scripts
    const html = `
    <!DOCTYPE html>
    <html lang="${langConfig.locale.split('-')[0]}">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${presentationData.title}</title>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Montserrat:wght@400;500;600;700&display=swap">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/reveal.js/4.4.0/reveal.min.css">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/reveal.js/4.4.0/theme/night.min.css">
        <style>
            :root {
                --primary-color: #9d4edd;
                --secondary-color: #5a189a;
                --accent-color: #ff6b6b;
                --bg-color: #151524;
                --text-color: #e9ecef;
            }
            
            body {
                background-color: var(--bg-color);
                font-family: 'Poppins', sans-serif;
            }
            
            .reveal .slides {
                text-align: left;
            }
            
            .slide-background {
                background: linear-gradient(145deg, #1e1e30, #0f0f1a);
            }
            
            .theme-${presentationData.style} .slide-background {
                ${getThemeBackground(presentationData.style)}
            }
            
            .reveal h1, .reveal h2, .reveal h3 {
                margin-bottom: 0.5em;
                color: var(--primary-color);
                text-shadow: 0 0 10px rgba(157, 78, 221, 0.3);
            }
            
            .reveal h1 {
                font-size: 2.5em;
            }
            
            .reveal h2 {
                font-size: 1.8em;
            }
            
            .reveal h3 {
                font-size: 1.4em;
                color: var(--accent-color);
            }
            
            .reveal p, .reveal li {
                font-size: 1.2em;
                margin-bottom: 0.5em;
                color: var(--text-color);
            }
            
            .reveal ul, .reveal ol {
                margin-left: 1.5em;
            }
            
            .content-columns {
                display: flex;
                gap: 2em;
            }
            
            .content-text {
                flex: 1;
            }
            
            .content-image {
                flex: 1;
                display: flex;
                justify-content: center;
                align-items: center;
            }
            
            .content-image img {
                max-width: 100%;
                border-radius: 8px;
                box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
            }
            
            .slide-title {
                text-align: center;
                padding: 2em 0;
            }
            
            .conclusion-note {
                margin-top: 2em;
                font-style: italic;
                text-align: center;
            }
        </style>
    </head>
    <body>
        <div class="reveal theme-${presentationData.style}">
            <div class="slides">
                ${slidesContainer.innerHTML}
            </div>
        </div>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/reveal.js/4.4.0/reveal.min.js"></script>
        <script>
            // Initialize Reveal.js
            const deck = new Reveal({
                controls: true,
                progress: true,
                center: false,
                hash: false,
                transition: 'slide',
                backgroundTransition: 'fade'
            });
            
            deck.initialize();
        </script>
    </body>
    </html>
    `;
    
    // Create a file and trigger download
    triggerDownload(html, `${sanitizeFileName(presentationData.title)}.html`, 'text/html');
    
    // Close the modal
    exportModal.style.display = 'none';
}

function exportToPDF() {
    const exportContainer = document.createElement('div');
    exportContainer.className = 'pdf-export-container';
    exportContainer.style.width = '1100px';  // Set a fixed width for PDF
    document.body.appendChild(exportContainer);
    
    // Clone the slides for export
    const slidesToExport = document.createElement('div');
    slidesToExport.innerHTML = slidesContainer.innerHTML;
    
    // Process each slide for PDF format
    const slides = slidesToExport.querySelectorAll('section');
    slides.forEach(slide => {
        // Create a page div for each slide
        const pageDiv = document.createElement('div');
        pageDiv.className = 'pdf-page';
        pageDiv.style.width = '1100px';
        pageDiv.style.height = '800px';
        pageDiv.style.background = 'linear-gradient(145deg, #1e1e30, #0f0f1a)';
        pageDiv.style.color = '#e9ecef';
        pageDiv.style.padding = '50px';
        pageDiv.style.marginBottom = '20px';
        pageDiv.style.boxSizing = 'border-box';
        pageDiv.style.fontFamily = "'Poppins', sans-serif";
        
        // Custom styling based on presentation style
        if (presentationData.style) {
            pageDiv.style.background = getThemeBackgroundCSS(presentationData.style);
        }
        
        // Add slide content to the page
        pageDiv.innerHTML = slide.innerHTML;
        
        // Add the page to the export container
        exportContainer.appendChild(pageDiv);
    });
    
    // Configure PDF options
    const options = {
        margin: [0, 0, 0, 0],
        filename: `${sanitizeFileName(presentationData.title)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'px', format: 'a4', orientation: 'landscape' }
    };
    
    // Generate PDF from the container
    html2pdf().set(options).from(exportContainer).save().then(() => {
        // Remove the temporary container after export
        document.body.removeChild(exportContainer);
        
        // Close the modal
        exportModal.style.display = 'none';
    });
}

function exportToPPTX() {
    // Check if Canva MCP is available
    if (!canvaMcpAvailable) {
        // Show the modal with setup instructions highlighted
        const setupInfo = document.querySelector('.mcp-setup-info');
        if (setupInfo) {
            setupInfo.style.animation = 'pulse 2s';
            setTimeout(() => {
                setupInfo.style.animation = '';
            }, 2000);
        }
        return;
    }
    
    // Show loading state while connecting to Canva
    const exportContainer = document.querySelector('.modal-content');
    const loadingIndicator = document.createElement('div');
    loadingIndicator.className = 'canva-loading';
    loadingIndicator.innerHTML = `
        <div class="canva-spinner"></div>
        <p>Connecting to Canva...</p>
    `;
    exportContainer.appendChild(loadingIndicator);
    
    // Create presentation in Canva using their API
    createCanvaPresentation(presentationData)
        .then(response => {
            // Remove loading indicator
            exportContainer.removeChild(loadingIndicator);
            
            // Close the modal
            exportModal.style.display = 'none';
            
            // Open Canva in a new tab
            if (response && response.design && response.design.urls && response.design.urls.edit_url) {
                window.open(response.design.urls.edit_url, '_blank');
            } else {
                throw new Error('Failed to get Canva edit URL');
            }
        })
        .catch(error => {
            console.error('Error creating Canva presentation:', error);
            
            // Remove loading indicator
            if (exportContainer.contains(loadingIndicator)) {
                exportContainer.removeChild(loadingIndicator);
            }
            
            // Show error message
            alert('Failed to create presentation in Canva. Please check the console for details.');
        });
}

// Create a presentation in Canva using their API
async function createCanvaPresentation(presentationData) {
    try {
        // Configure Canva API details
        const apiUrl = 'https://api.canva.com/rest/v1/designs';
        
        // Get Canva access token from MCP server
        const canvaToken = await getCanvaAccessToken();
        
        // Prepare the request payload
        const payload = {
            design_type: {
                type: 'preset',
                name: 'presentation'
            },
            title: presentationData.title || 'Generated Presentation'
        };
        
        // Make API request to create a new presentation
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${canvaToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            throw new Error(`Canva API error: ${response.status}`);
        }
        
        // Get the new design data
        const designData = await response.json();
        
        // If we have slides, add them to the Canva presentation
        if (presentationData.slides && presentationData.slides.length > 0) {
            // In a real implementation, we would now use additional Canva API endpoints
            // to add content to the presentation, such as:
            // - Upload images with the Assets API
            // - Add text and other elements with the Design Content API
            // - Configure slides with the appropriate API endpoints
            
            // This would typically require multiple API calls to:
            // 1. Convert our slide HTML content to Canva-compatible format
            // 2. Upload any images used in the slides
            // 3. Create the slides with proper layout and styling
            // 4. Add all elements to the presentation
            
            console.log(`Created Canva presentation with ${presentationData.slides.length} slides`);
            
            // For each slide, we would process its content
            // presentationData.slides.forEach((slide, index) => {
            //     // Process slide content and add to Canva presentation
            //     // This would use additional Canva API endpoints
            // });
        }
        
        return designData;
    } catch (error) {
        console.error('Error in createCanvaPresentation:', error);
        throw error;
    }
}

// Get access token for Canva API from MCP server
async function getCanvaAccessToken() {
    try {
        // In a real implementation, this would connect to a Canva MCP server to get the token
        // The implementation depends on which MCP client is being used (Cursor, Claude Desktop, etc.)
        
        // For example, with cursor-mcp API, it would look something like:
        // const mcpResponse = await fetch('http://localhost:3000/mcp/canva/get_token', {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify({})
        // });
        // const tokenData = await mcpResponse.json();
        // return tokenData.access_token;
        
        // For demo purposes, we'll check if window.canvaMcp exists (which would be injected by the MCP client)
        if (window.canvaMcp && typeof window.canvaMcp.getToken === 'function') {
            return await window.canvaMcp.getToken();
        }
        
        // If we get here, MCP is not properly configured
        throw new Error('Canva MCP server not configured');
    } catch (error) {
        console.error('Error getting Canva token:', error);
        alert('Canva MCP server not configured. Please set up the Canva MCP server following the instructions in the export modal.');
        throw error;
    }
}

// Function to convert HTML content to Canva-compatible format
// This would be used in a full implementation to process slide content
function convertHtmlToCanvaFormat(htmlContent) {
    // This is a simplified example of what would be a complex conversion process
    // In a real implementation, this would parse the HTML and convert it to
    // Canva-compatible format, handling text, images, layouts, etc.
    
    // For demo purposes, we just log that we're processing the content
    console.log('Converting HTML to Canva format:', htmlContent.substring(0, 100) + '...');
    
    // Mock return object that resembles what a real converter might return
    return {
        elements: [
            {
                type: 'text',
                content: 'Sample converted content'
            }
        ]
    };
}

// Helper functions
function sanitizeFileName(filename) {
    // Remove characters that could cause issues in filenames
    return filename.replace(/[^\w\-\s]/g, '').replace(/\s+/g, '_');
}

function getThemeBackground(style) {
    const backgrounds = {
        professional: 'background: linear-gradient(135deg, #2c3e50, #1a2a38);',
        creative: 'background: linear-gradient(135deg, #614385, #516395);',
        academic: 'background: linear-gradient(135deg, #243B55, #141E30);',
        minimal: 'background: linear-gradient(135deg, #232526, #414345);',
        vibrant: 'background: linear-gradient(135deg, #6441A5, #2a0845);'
    };
    
    return backgrounds[style] || backgrounds.professional;
}

function getThemeBackgroundCSS(style) {
    const backgrounds = {
        professional: 'linear-gradient(135deg, #2c3e50, #1a2a38)',
        creative: 'linear-gradient(135deg, #614385, #516395)',
        academic: 'linear-gradient(135deg, #243B55, #141E30)',
        minimal: 'linear-gradient(135deg, #232526, #414345)',
        vibrant: 'linear-gradient(135deg, #6441A5, #2a0845)'
    };
    
    return backgrounds[style] || backgrounds.professional;
}

function triggerDownload(content, filename, contentType) {
    // Create a blob with the content
    const blob = new Blob([content], { type: contentType });
    
    // Create a temporary link element
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    
    // Trigger the download
    document.body.appendChild(link);
    link.click();
    
    // Clean up
    document.body.removeChild(link);
}

// Enhance slide design with better visual elements
function enhanceSlideDesign(slides, style) {
    // Get appropriate design elements based on style
    const designElements = getDesignElements(style);
    
    return slides.map((slide, index) => {
        let enhancedContent = slide.content;
        
        // Add style-appropriate background elements and visual enhancements
        if (slide.type === 'title') {
            // Special formatting for title slides
            enhancedContent = `
                <div class="enhanced-slide title-slide" style="${designElements.titleSlideStyles}">
                    <div class="slide-decoration top-left" style="${designElements.decorationStyles.topLeft}"></div>
                    <div class="slide-decoration top-right" style="${designElements.decorationStyles.topRight}"></div>
                    ${enhancedContent}
                    <div class="slide-decoration bottom-left" style="${designElements.decorationStyles.bottomLeft}"></div>
                    <div class="slide-decoration bottom-right" style="${designElements.decorationStyles.bottomRight}"></div>
                </div>
            `;
        } else if (slide.type === 'conclusion') {
            // Special formatting for conclusion slides
            enhancedContent = `
                <div class="enhanced-slide conclusion-slide" style="${designElements.conclusionSlideStyles}">
                    <div class="slide-decoration top" style="${designElements.decorationStyles.top}"></div>
                    ${enhancedContent}
                    <div class="slide-decoration bottom" style="${designElements.decorationStyles.bottom}"></div>
                </div>
            `;
        } else {
            // Different layouts for content slides based on slide index
            if (index % 3 === 0) {
                // Standard layout with left accent
                enhancedContent = `
                    <div class="enhanced-slide content-slide" style="${designElements.contentSlideStyles}">
                        <div class="slide-accent" style="${designElements.accentStyles}"></div>
                        ${enhancedContent}
                    </div>
                `;
            } else if (index % 3 === 1) {
                // Right-accented layout with different flex direction
                enhancedContent = `
                    <div class="enhanced-slide content-slide" style="${designElements.contentSlideStyles}; display: flex; flex-direction: row-reverse; justify-content: space-between; align-items: center;">
                        <div class="slide-accent" style="position: absolute; top: 0; right: 0; width: 8px; height: 100%; background: linear-gradient(to bottom, rgba(255,255,255,0.8), rgba(255,255,255,0.2));"></div>
                        ${enhancedContent}
                    </div>
                `;
            } else {
                // Top-accented layout with grid display
                enhancedContent = `
                    <div class="enhanced-slide content-slide" style="${designElements.contentSlideStyles}; display: grid; grid-template-rows: auto 1fr; text-align: center;">
                        <div class="slide-accent" style="position: absolute; top: 0; left: 0; width: 100%; height: 8px; background: linear-gradient(to right, rgba(255,255,255,0.2), rgba(255,255,255,0.8), rgba(255,255,255,0.2));"></div>
                        ${enhancedContent}
                    </div>
                `;
            }
        }
        
        // Apply consistent text styling based on the selected presentation style
        enhancedContent = enhancedContent
            .replace(/<h1/g, `<h1 style="${designElements.h1Styles}"`)
            .replace(/<h2/g, `<h2 style="${designElements.h2Styles}"`)
            .replace(/<h3/g, `<h3 style="${designElements.h3Styles}"`)
            .replace(/<p/g, `<p style="${designElements.pStyles}"`)
            .replace(/<ul/g, `<ul style="${designElements.ulStyles}"`)
            .replace(/<ol/g, `<ol style="${designElements.olStyles}"`)
            .replace(/<li/g, `<li style="${designElements.liStyles}"`);
        
        return {
            ...slide,
            content: enhancedContent
        };
    });
}

// Get design elements for different presentation styles
function getDesignElements(style) {
    // Base styles common to all themes
    const baseElements = {
        h1Styles: "margin-bottom: 0.5em; font-size: 3em; font-weight: 700; text-align: center;",
        h2Styles: "margin-bottom: 0.5em; font-size: 2.2em; font-weight: 600;",
        h3Styles: "margin-bottom: 0.5em; font-size: 1.8em; font-weight: 500;",
        pStyles: "margin-bottom: 1em; font-size: 1.4em; line-height: 1.5;",
        ulStyles: "margin-left: 1.5em; margin-bottom: 1.5em;",
        olStyles: "margin-left: 1.5em; margin-bottom: 1.5em;",
        liStyles: "margin-bottom: 0.7em; font-size: 1.3em; line-height: 1.4;"
    };
    
    // SVG decorations paths
    const svgDecorations = {
        wave: "assets/images/decorations/wave.svg",
        blob: "assets/images/decorations/blob.svg",
        circles: "assets/images/decorations/circles.svg",
        grid: "assets/images/decorations/grid.svg",
        dots: "assets/images/decorations/dots.svg",
        diamonds: "assets/images/decorations/diamonds.svg",
        radial: "assets/images/decorations/radial.svg",
        stars: "assets/images/decorations/stars.svg"
    };
    
    // Style-specific elements
    switch(style) {
        case 'professional':
            return {
                ...baseElements,
                titleSlideStyles: "text-align: center; padding: 1em;",
                contentSlideStyles: "padding: 1em 2em;",
                conclusionSlideStyles: "padding: 1em 2em; text-align: center;",
                accentStyles: "position: absolute; top: 0; left: 0; width: 8px; height: 100%; background: linear-gradient(to bottom, #2c3e50, #1a2a38);",
                decorationStyles: {
                    topLeft: `position: absolute; top: -20px; left: -20px; width: 150px; height: 150px; background-image: url('${svgDecorations.circles}'); background-size: contain; background-repeat: no-repeat; opacity: 0.4;`,
                    topRight: `position: absolute; top: -20px; right: -20px; width: 150px; height: 150px; background-image: url('${svgDecorations.diamonds}'); background-size: contain; background-repeat: no-repeat; opacity: 0.3;`,
                    bottomLeft: `position: absolute; bottom: -40px; left: 0; width: 100%; height: 100px; background-image: url('${svgDecorations.wave}'); background-size: cover; background-repeat: no-repeat; opacity: 0.2;`,
                    bottomRight: `position: absolute; bottom: -20px; right: -20px; width: 150px; height: 150px; background-image: url('${svgDecorations.grid}'); background-size: contain; background-repeat: no-repeat; opacity: 0.3;`,
                    top: `position: absolute; top: 0; left: 0; width: 100%; height: 8px; background: linear-gradient(to right, #2c3e50, #1a2a38);`,
                    bottom: `position: absolute; bottom: 0; left: 0; width: 100%; height: 8px; background: linear-gradient(to right, #2c3e50, #1a2a38);`
                }
            };
        case 'creative':
            return {
                ...baseElements,
                h1Styles: baseElements.h1Styles + "background: linear-gradient(45deg, #614385, #516395); -webkit-background-clip: text; -webkit-text-fill-color: transparent; text-shadow: 0 2px 10px rgba(97, 67, 133, 0.3);",
                h2Styles: baseElements.h2Styles + "color: #614385;",
                h3Styles: baseElements.h3Styles + "color: #516395;",
                titleSlideStyles: "text-align: center; padding: 1em; position: relative; overflow: hidden;",
                contentSlideStyles: "padding: 1em 2em; position: relative; overflow: hidden;",
                conclusionSlideStyles: "padding: 1em 2em; text-align: center; position: relative; overflow: hidden;",
                accentStyles: `position: absolute; top: -50px; right: -50px; width: 200px; height: 200px; background-image: url('${svgDecorations.radial}'); background-size: contain; background-repeat: no-repeat;`,
                decorationStyles: {
                    topLeft: `position: absolute; top: -20px; left: -20px; width: 250px; height: 250px; background-image: url('${svgDecorations.blob}'); background-size: contain; background-repeat: no-repeat; transform: rotate(-45deg);`,
                    topRight: `position: absolute; top: -40px; right: -40px; width: 200px; height: 200px; background-image: url('${svgDecorations.circles}'); background-size: contain; background-repeat: no-repeat;`,
                    bottomLeft: `position: absolute; bottom: -40px; left: -40px; width: 200px; height: 200px; background-image: url('${svgDecorations.stars}'); background-size: contain; background-repeat: no-repeat;`,
                    bottomRight: `position: absolute; bottom: -30px; right: 0; width: 100%; height: 100px; background-image: url('${svgDecorations.wave}'); background-size: cover; background-repeat: no-repeat; transform: scaleX(-1); opacity: 0.5;`,
                    top: "position: absolute; top: 20px; left: 5%; width: 90%; height: 4px; background: linear-gradient(to right, rgba(97, 67, 133, 0.7), rgba(81, 99, 149, 0.7));",
                    bottom: "position: absolute; bottom: 20px; left: 5%; width: 90%; height: 4px; background: linear-gradient(to right, rgba(81, 99, 149, 0.7), rgba(97, 67, 133, 0.7));"
                }
            };
        case 'academic':
            return {
                ...baseElements,
                titleSlideStyles: "text-align: center; padding: 1em; border-bottom: 2px solid rgba(36, 59, 85, 0.5);",
                contentSlideStyles: "padding: 1em 2em; border-left: 4px solid rgba(36, 59, 85, 0.8);",
                conclusionSlideStyles: "padding: 1em 2em; text-align: center; border-top: 2px solid rgba(36, 59, 85, 0.5);",
                accentStyles: "position: absolute; top: 0; left: 0; width: 100%; height: 10px; background: linear-gradient(to right, #243B55, #141E30);",
                decorationStyles: {
                    topLeft: `position: absolute; top: 20px; left: 20px; width: 100px; height: 100px; background-image: url('${svgDecorations.grid}'); background-size: contain; background-repeat: no-repeat; opacity: 0.3;`,
                    topRight: `position: absolute; top: 20px; right: 20px; width: 100px; height: 100px; background-image: url('${svgDecorations.dots}'); background-size: contain; background-repeat: no-repeat; opacity: 0.3;`,
                    bottomLeft: `position: absolute; bottom: 20px; left: 20px; width: 100px; height: 100px; background-image: url('${svgDecorations.diamonds}'); background-size: contain; background-repeat: no-repeat; opacity: 0.3;`,
                    bottomRight: `position: absolute; bottom: 20px; right: 20px; width: 100px; height: 100px; background-image: url('${svgDecorations.circles}'); background-size: contain; background-repeat: no-repeat; opacity: 0.3;`,
                    top: "position: absolute; top: 0; left: 0; width: 100%; height: 6px; background: #243B55;",
                    bottom: "position: absolute; bottom: 0; left: 0; width: 100%; height: 6px; background: #243B55;"
                }
            };
        case 'minimal':
            return {
                ...baseElements,
                titleSlideStyles: "text-align: center; padding: 2em;",
                contentSlideStyles: "padding: 2em;",
                conclusionSlideStyles: "padding: 2em; text-align: center;",
                accentStyles: "position: absolute; bottom: 0; left: 10%; width: 80%; height: 2px; background: rgba(255, 255, 255, 0.2);",
                decorationStyles: {
                    topLeft: `position: absolute; top: 20px; left: 20px; width: 60px; height: 60px; background-image: url('${svgDecorations.dots}'); background-size: contain; background-repeat: no-repeat; opacity: 0.2;`,
                    topRight: `position: absolute; top: 20px; right: 20px; width: 60px; height: 60px; background-image: url('${svgDecorations.dots}'); background-size: contain; background-repeat: no-repeat; opacity: 0.2;`,
                    bottomLeft: `position: absolute; bottom: 20px; left: 20px; width: 60px; height: 60px; background-image: url('${svgDecorations.dots}'); background-size: contain; background-repeat: no-repeat; opacity: 0.2;`,
                    bottomRight: `position: absolute; bottom: 20px; right: 20px; width: 60px; height: 60px; background-image: url('${svgDecorations.dots}'); background-size: contain; background-repeat: no-repeat; opacity: 0.2;`,
                    top: "position: absolute; top: 40px; left: 0; width: 100%; height: 1px; background: rgba(255, 255, 255, 0.1);",
                    bottom: "position: absolute; bottom: 40px; left: 0; width: 100%; height: 1px; background: rgba(255, 255, 255, 0.1);"
                }
            };
        case 'vibrant':
            return {
                ...baseElements,
                h1Styles: baseElements.h1Styles + "color: white; text-shadow: 0 2px 15px rgba(0, 0, 0, 0.7);",
                h2Styles: baseElements.h2Styles + "color: #FFFFFF;",
                h3Styles: baseElements.h3Styles + "color: #E0E0E0;",
                titleSlideStyles: "text-align: center; padding: 1em; position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%;",
                contentSlideStyles: "padding: 1em 2em; position: relative; overflow: hidden; display: grid; grid-template-columns: 1fr 1fr; grid-gap: 30px; align-items: center;",
                conclusionSlideStyles: "padding: 1em 2em; text-align: center; position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: space-around; height: 100%;",
                accentStyles: `position: absolute; top: -50px; right: -50px; width: 250px; height: 250px; background-image: url('${svgDecorations.radial}'); background-size: contain; background-repeat: no-repeat;`,
                decorationStyles: {
                    topLeft: `position: absolute; top: -80px; left: -80px; width: 300px; height: 300px; background-image: url('${svgDecorations.blob}'); background-size: contain; background-repeat: no-repeat; transform: rotate(120deg);`,
                    topRight: `position: absolute; top: -40px; right: -40px; width: 200px; height: 200px; background-image: url('${svgDecorations.stars}'); background-size: contain; background-repeat: no-repeat;`,
                    bottomLeft: `position: absolute; bottom: -40px; left: -40px; width: 200px; height: 200px; background-image: url('${svgDecorations.circles}'); background-size: contain; background-repeat: no-repeat;`,
                    bottomRight: `position: absolute; bottom: -30px; right: 0; width: 100%; height: 100px; background-image: url('${svgDecorations.wave}'); background-size: cover; background-repeat: no-repeat; opacity: 0.7;`,
                    top: "position: absolute; top: 10px; left: 5%; width: 90%; height: 6px; background: linear-gradient(to right, #6441A5, #2a0845);",
                    bottom: "position: absolute; bottom: 10px; left: 5%; width: 90%; height: 6px; background: linear-gradient(to right, #2a0845, #6441A5);"
                }
            };
        default:
            return {
                ...baseElements,
                titleSlideStyles: "text-align: center; padding: 1em;",
                contentSlideStyles: "padding: 1em 2em;",
                conclusionSlideStyles: "padding: 1em 2em; text-align: center;",
                accentStyles: "position: absolute; top: 0; left: 0; width: 8px; height: 100%; background: linear-gradient(to bottom, #9d4edd, #5a189a);",
                decorationStyles: {
                    topLeft: `position: absolute; top: -20px; left: -20px; width: 150px; height: 150px; background-image: url('${svgDecorations.circles}'); background-size: contain; background-repeat: no-repeat; opacity: 0.4;`,
                    topRight: `position: absolute; top: -20px; right: -20px; width: 150px; height: 150px; background-image: url('${svgDecorations.diamonds}'); background-size: contain; background-repeat: no-repeat; opacity: 0.3;`,
                    bottomLeft: `position: absolute; bottom: -40px; left: 0; width: 100%; height: 100px; background-image: url('${svgDecorations.wave}'); background-size: cover; background-repeat: no-repeat; opacity: 0.3;`,
                    bottomRight: `position: absolute; bottom: -20px; right: -20px; width: 150px; height: 150px; background-image: url('${svgDecorations.blob}'); background-size: contain; background-repeat: no-repeat; opacity: 0.3;`,
                    top: "position: absolute; top: 0; left: 0; width: 100%; height: 8px; background: linear-gradient(to right, #9d4edd, #5a189a);",
                    bottom: "position: absolute; bottom: 0; left: 0; width: 100%; height: 8px; background: linear-gradient(to right, #9d4edd, #5a189a);"
                }
            };
    }
}

// Generate a harmonious color palette
function generateHarmoniousPalette(baseHex) {
    const baseRgb = hexToRgb(baseHex);
    if (!baseRgb) return null;
    const baseHsl = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);

    const palette = {
        primary: baseHex,
        analogous1: '',
        analogous2: '',
        complementary: '',
        textLight: '#F0F0F0', // Slightly off-white for softer look
        textDark: '#212121',  // Slightly off-black
        backgroundDark: '',
        backgroundLight: '',
        accent: '',
        secondary: '',
        text: '',       // Final text color
        background: '' // Final background color
    };

    // --- Background Generation ---
    // Ensure background has moderate saturation and is clearly dark or light
    let bgH = baseHsl.h;
    let bgS = Math.max(10, Math.min(50, baseHsl.s - 15)); // Desaturate slightly for background
    let bgL;
    let isDarkBackground;

    if (baseHsl.l < 55) { // If original is somewhat dark, make it clearly dark
        bgL = Math.max(10, Math.min(30, baseHsl.l - 15));
        isDarkBackground = true;
        palette.text = palette.textLight;
    } else { // If original is somewhat light, make it clearly light
        bgL = Math.max(85, Math.min(95, baseHsl.l + 25));
        isDarkBackground = false;
        palette.text = palette.textDark;
    }
    let bgRgb = hslToRgb(bgH, bgS, bgL);
    palette.background = rgbToHex(bgRgb.r, bgRgb.g, bgRgb.b);

    // --- Accent Color (Complementary) ---
    // Ensure accent contrasts well with the background
    let accH = (baseHsl.h + 180) % 360;
    let accS = Math.max(50, Math.min(85, baseHsl.s + 10)); // Keep accent saturated
    let accL;
    // Force accent lightness to contrast with background lightness
    if (isDarkBackground) {
        accL = Math.max(55, Math.min(75, baseHsl.l + 30)); // Make accent lighter
    } else {
        accL = Math.max(25, Math.min(45, baseHsl.l - 30)); // Make accent darker
    }
    let accRgb = hslToRgb(accH, accS, accL);
    palette.accent = rgbToHex(accRgb.r, accRgb.g, accRgb.b);

    // --- Secondary Color (Analogous) ---
    // Choose one analogous, ensure some contrast with primary
    let secH = (baseHsl.h + 35) % 360; // Shift hue slightly more
    let secS = Math.max(30, Math.min(70, baseHsl.s));
    let secL = isDarkBackground ? Math.min(60, baseHsl.l + 15) : Math.max(40, baseHsl.l - 15); // Adjust lightness slightly from base
    let secRgb = hslToRgb(secH, secS, secL);
    palette.secondary = rgbToHex(secRgb.r, secRgb.g, secRgb.b);

     // Store the original primary for potential use as highlight
    palette.highlight = palette.primary;
    // Re-assign primary based on background for consistency (e.g., use a slightly adjusted version)
    palette.primary = isDarkBackground ? rgbToHex(hslToRgb(baseHsl.h, baseHsl.s, Math.min(50, baseHsl.l + 10)).r, hslToRgb(baseHsl.h, baseHsl.s, Math.min(50, baseHsl.l + 10)).g, hslToRgb(baseHsl.h, baseHsl.s, Math.min(50, baseHsl.l + 10)).b) : rgbToHex(hslToRgb(baseHsl.h, baseHsl.s, Math.max(60, baseHsl.l - 10)).r, hslToRgb(baseHsl.h, baseHsl.s, Math.max(60, baseHsl.l - 10)).g, hslToRgb(baseHsl.h, baseHsl.s, Math.max(60, baseHsl.l - 10)).b);

    // Log the generated palette for debugging
    console.log("Generated Palette:", palette);

    return palette;
}

// Export to standard PowerPoint format (PPTX)
function exportStandardPPT() {
    try {
        // Show loading indicator
        const exportContainer = document.querySelector('.modal-content');
        const loadingIndicator = document.createElement('div');
        loadingIndicator.className = 'loading-indicator';
        loadingIndicator.innerHTML = `
            <div class="spinner"></div>
            <p>Generating PowerPoint file...</p>
        `;
        exportContainer.appendChild(loadingIndicator);

        // Create a new PowerPoint presentation using PptxGenJS
        const pptx = new PptxGenJS();

        // Set presentation properties
        pptx.title = presentationData.title;
        pptx.subject = "Generated Presentation";
        pptx.author = "Slide Presentation Generator";

        // Define base theme color based on style
        let baseColorHex;
        switch(presentationData.style) {
            case 'professional': baseColorHex = '#2c3e50'; break;
            case 'creative':     baseColorHex = '#614385'; break;
            case 'academic':     baseColorHex = '#243B55'; break;
            case 'minimal':      baseColorHex = '#414345'; break;
            case 'vibrant':      baseColorHex = '#6441A5'; break;
            default:             baseColorHex = '#9d4edd';
        }

        // Generate the harmonious color palette
        const themePalette = generateHarmoniousPalette(baseColorHex);
        if (!themePalette) {
             throw new Error("Failed to generate color palette.");
        }

        // Use helper to remove hash for PptxGenJS color values
        const C = (hexColor) => hexColor.substring(1);

        // Set default font and layout
        pptx.layout = 'LAYOUT_16x9'; // Standard widescreen layout
        pptx.theme = {
            bodyFontFace: 'Poppins, Calibri, Arial, sans-serif',
            titleFontFace: 'Montserrat, Calibri, Arial, sans-serif'
        };

        // Define Golden Ratio inspired font sizes
        const fontSizes = {
             body: 16, // Base size
             h3: 20,   // body * ~1.25
             h2: 28,   // h3 * 1.4
             h1: 36,   // h2 * ~1.3
             title: 44 // Larger title for title slide
        };
        const lineSpacingBody = 28; // Fixed line spacing for body text
        const lineSpacingHeading = 40; // Fixed line spacing for headings

        // --- Define Slide Masters with improved colors and simple layout elements ---

        // Title Slide Master
        pptx.defineSlideMaster({
            title: 'TITLE_SLIDE',
            background: { color: C(themePalette.background) },
            objects: [
                { 'rect': { x: 0, y: 0, w: '100%', h: '100%', fill: { color: C(themePalette.background) } } },
                // Simple bottom accent bar
                { 'rect': { x: 0, y: '92%', w: '100%', h: '8%', fill: { color: C(themePalette.primary) } } },
                { 'line': { x: 0, y: '92%', w: '100%', h: 0, line: { color: C(themePalette.accent), width: 1.5 } } } // Accent line
            ],
            slideNumber: { x: '95%', y: '96%', color: C(themePalette.text), fontFace: 'Poppins', fontSize: 10 }
        });

        // Content Slide Master (Left Accent)
        pptx.defineSlideMaster({
            title: 'CONTENT_LEFT_ACCENT',
            background: { color: C(themePalette.background) },
            objects: [
                { 'rect': { x: 0, y: 0, w: '100%', h: '100%', fill: { color: C(themePalette.background) } } },
                // Left accent bar
                { 'rect': { x: 0, y: 0, w: '5%', h: '100%', fill: { color: C(themePalette.primary) } } },
                { 'line': { x: '5%', y: 0, w: 0, h: '100%', line: { color: C(themePalette.accent), width: 1.5 } } }
            ],
            slideNumber: { x: '95%', y: '96%', color: C(themePalette.text), fontFace: 'Poppins', fontSize: 10 }
        });

        // Content Slide Master (Right Accent)
        pptx.defineSlideMaster({
            title: 'CONTENT_RIGHT_ACCENT',
            background: { color: C(themePalette.background) },
            objects: [
                { 'rect': { x: 0, y: 0, w: '100%', h: '100%', fill: { color: C(themePalette.background) } } },
                // Right accent bar
                { 'rect': { x: '95%', y: 0, w: '5%', h: '100%', fill: { color: C(themePalette.primary) } } },
                { 'line': { x: '95%', y: 0, w: 0, h: '100%', line: { color: C(themePalette.accent), width: 1.5 } } }
            ],
            slideNumber: { x: '95%', y: '96%', color: C(themePalette.text), fontFace: 'Poppins', fontSize: 10 }
        });

        // Content Slide Master (Top Accent)
        pptx.defineSlideMaster({
            title: 'CONTENT_TOP_ACCENT',
            background: { color: C(themePalette.background) },
            objects: [
                { 'rect': { x: 0, y: 0, w: '100%', h: '100%', fill: { color: C(themePalette.background) } } },
                // Top accent bar
                { 'rect': { x: 0, y: 0, w: '100%', h: '6%', fill: { color: C(themePalette.primary) } } },
                 { 'line': { x: 0, y: '6%', w: '100%', h: 0, line: { color: C(themePalette.accent), width: 1.5 } } }
            ],
            slideNumber: { x: '95%', y: '96%', color: C(themePalette.text), fontFace: 'Poppins', fontSize: 10 }
        });

        // Conclusion Slide Master
        pptx.defineSlideMaster({
            title: 'CONCLUSION_SLIDE',
            background: { color: C(themePalette.background) },
            objects: [
                { 'rect': { x: 0, y: 0, w: '100%', h: '100%', fill: { color: C(themePalette.background) } } },
                // Top decorative element
                { 'rect': { x: 0, y: 0, w: '100%', h: '10%', fill: { color: C(themePalette.primary) } } },
                { 'line': { x: 0, y: '10%', w: '100%', h: 0, line: { color: C(themePalette.accent), width: 1.5 } } }
            ],
            slideNumber: { x: '95%', y: '96%', color: C(themePalette.text), fontFace: 'Poppins', fontSize: 10 }
        });

        // Simplified layout constants (percentages)
        const G = 1.618;
        const marginX = 0.08; // 8% horizontal margin
        const marginY = 0.08; // 8% vertical margin
        const titleHeight = 0.15; // 15% height for title area
        const contentAreaWidth = 1.0 - 2 * marginX;
        const contentAreaHeight = 1.0 - 2 * marginY - titleHeight;
        const splitPointX = marginX + contentAreaWidth / G; // ~61.8% point for left/right split
        const splitPointY = marginY + titleHeight + contentAreaHeight / G; // ~61.8% point for top/bottom split

        // Helper to convert ratio to percentage string
        const P = (val) => (val * 100).toFixed(1) + '%';

        // Create slides for each slide in our presentation
        presentationData.slides.forEach((slide, index) => {
            // Choose appropriate master slide based on slide type and index
            let masterName;
            let layoutType = 'left'; // Default
            if (slide.type === 'title') {
                masterName = 'TITLE_SLIDE';
                layoutType = 'title';
            } else if (slide.type === 'conclusion') {
                masterName = 'CONCLUSION_SLIDE';
                layoutType = 'conclusion';
            } else if (index % 3 === 0) {
                masterName = 'CONTENT_LEFT_ACCENT';
                layoutType = 'left';
            } else if (index % 3 === 1) {
                masterName = 'CONTENT_RIGHT_ACCENT';
                layoutType = 'right';
            } else {
                masterName = 'CONTENT_TOP_ACCENT';
                layoutType = 'top';
            }

            // Create a new slide
            const pptxSlide = pptx.addSlide({ masterName });

            // Extract text from HTML content
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = slide.content;

            // Extract relevant content
            const headings = tempDiv.querySelectorAll('h1, h2, h3');
            const paragraphs = tempDiv.querySelectorAll('p');
            const lists = tempDiv.querySelectorAll('ul, ol');

            // Add content based on slide type and layout
            if (layoutType === 'title') {
                // Title slide layout - Centered
                const titleY = 0.30; // Adjusted Y position
                const titleH = 0.20;
                const subTitleY = titleY + titleH + 0.03;
                const subTitleH = 0.15;
                const infoY = subTitleY + subTitleH + 0.02;
                const infoH = 0.10;

                // Main title (h1)
                if (headings.length > 0 && headings[0].tagName === 'H1') {
                    pptxSlide.addText(headings[0].textContent, {
                        x: P(marginX), y: P(titleY), w: P(contentAreaWidth), h: P(titleH),
                        fontSize: fontSizes.title,
                        color: C(themePalette.accent),
                        bold: true,
                        fontFace: 'Montserrat',
                        align: 'center',
                        valign: 'middle'
                    });
                }

                // Subtitle (h3)
                if (headings.length > 1) {
                    pptxSlide.addText(headings[1].textContent, {
                        x: P(marginX + 0.05), y: P(subTitleY), w: P(contentAreaWidth - 0.1), h: P(subTitleH),
                        fontSize: fontSizes.h2,
                        color: C(themePalette.text),
                        fontFace: 'Poppins',
                        align: 'center',
                        valign: 'top'
                    });
                }

                // Date or additional info (p)
                if (paragraphs.length > 0) {
                    pptxSlide.addText(paragraphs[0].textContent, {
                        x: P(marginX + 0.05), y: P(infoY), w: P(contentAreaWidth - 0.1), h: P(infoH),
                        fontSize: fontSizes.body,
                        color: C(themePalette.text),
                        fontFace: 'Poppins',
                        align: 'center',
                        valign: 'top',
                        italic: true
                    });
                }

            } else if (layoutType === 'conclusion') {
                // Conclusion slide layout - Centered
                const titleY = 0.15;
                const titleH = 0.15;
                const contentY = titleY + titleH + 0.05;
                const contentH = 0.45;
                const noteY = contentY + contentH + 0.05;
                const noteH = 0.10;

                // Title (H2)
                if (headings.length > 0) {
                    pptxSlide.addText(headings[0].textContent, {
                        x: P(marginX), y: P(titleY), w: P(contentAreaWidth), h: P(titleH),
                        fontSize: fontSizes.h1,
                        color: C(themePalette.accent),
                        bold: true,
                        fontFace: 'Montserrat',
                        align: 'center'
                    });
                }

                // Collect list items and paragraphs for main content
                let conclusionContent = [];
                lists.forEach(list => {
                     const items = list.querySelectorAll('li');
                     items.forEach(item => {
                         conclusionContent.push({
                             text: item.textContent,
                             options: { bullet: {type: 'bullet', indent: 25}, fontSize: fontSizes.h3, color: C(themePalette.text) }
                         });
                          conclusionContent.push({ text: '', options: { breakLine: true } });
                     });
                });
                 paragraphs.forEach((para, pIdx) => {
                    if(pIdx < paragraphs.length - 1) {
                         conclusionContent.push({ text: para.textContent, options: { fontSize: fontSizes.body, color: C(themePalette.text) } });
                         conclusionContent.push({ text: '', options: { breakLine: true } });
                    }
                 });

                // Add content block
                 if (conclusionContent.length > 0) {
                     pptxSlide.addText(conclusionContent, {
                         x: P(marginX + 0.05), y: P(contentY), w: P(contentAreaWidth - 0.1), h: P(contentH),
                         fontFace: 'Poppins',
                         lineSpacing: lineSpacingBody * 1.2 // Slightly larger spacing for conclusion points
                     });
                 }

                // Thank you note (last paragraph)
                if (paragraphs.length > 0) {
                    const thankYouText = paragraphs[paragraphs.length - 1].textContent;
                    pptxSlide.addText(thankYouText, {
                        x: P(marginX), y: P(noteY), w: P(contentAreaWidth), h: P(noteH),
                        fontSize: fontSizes.h2,
                        color: C(themePalette.accent),
                        fontFace: 'Montserrat',
                        align: 'center',
                        italic: true
                    });
                }

            } else {
                // --- Content slides layout (left, right, top accent) --- //
                const titleY = marginY;
                const accentBarWidth = 0.05;
                const effectiveMarginXStart = layoutType === 'left' ? marginX + accentBarWidth : marginX;
                const effectiveMarginXEnd = layoutType === 'right' ? marginX + accentBarWidth : marginX;
                const effectiveContentWidth = 1.0 - effectiveMarginXStart - effectiveMarginXEnd;

                const titleX = effectiveMarginXStart;
                const titleW = effectiveContentWidth;
                const contentStartY = titleY + titleHeight + 0.03;
                const availableContentH = 1.0 - contentStartY - marginY;
                const imageTextGap = 0.03;

                let imageSrc = null;
                const images = tempDiv.querySelectorAll('img');
                if (images.length > 0 && images[0].src && !images[0].src.includes('data:image/svg')) {
                    imageSrc = images[0].src;
                }

                let textX, textY, textW, textH;
                let imageX = null, imageY = null, imageW = null, imageH = null;

                // Tentukan dimensi Teks dan Gambar (jika ada)
                if (imageSrc) {
                    if (layoutType === 'left') { // Image Left, Text Right
                        imageW = effectiveContentWidth / G - imageTextGap / 2;
                        imageX = effectiveMarginXStart;
                        imageY = contentStartY;
                        imageH = availableContentH;
                        textX = imageX + imageW + imageTextGap;
                        textY = contentStartY;
                        textW = Math.max(0.1, 1.0 - textX - effectiveMarginXEnd); // Pastikan textW > 0
                        textH = availableContentH;
                    } else if (layoutType === 'right') { // Text Left, Image Right
                        textW = effectiveContentWidth / G - imageTextGap / 2;
                        textX = effectiveMarginXStart;
                        textY = contentStartY;
                        textH = availableContentH;
                        imageX = textX + textW + imageTextGap;
                        imageY = contentStartY;
                        imageW = Math.max(0.1, 1.0 - imageX - effectiveMarginXEnd); // Pastikan imageW > 0
                        imageH = availableContentH;
                    } else { // Text Top, Image Bottom
                        textX = effectiveMarginXStart;
                        textY = contentStartY;
                        textW = effectiveContentWidth;
                        textH = availableContentH / G - imageTextGap / 2;
                        imageX = effectiveMarginXStart;
                        imageY = textY + textH + imageTextGap;
                        imageW = effectiveContentWidth;
                        imageH = Math.max(0.1, 1.0 - imageY - marginY); // Pastikan imageH > 0
                    }
                } else {
                    // Jika tidak ada gambar, teks mengisi seluruh area konten
                    textX = effectiveMarginXStart;
                    textY = contentStartY;
                    textW = effectiveContentWidth;
                    textH = availableContentH;
                }
                 // Pastikan dimensi tidak negatif atau terlalu kecil
                textW = Math.max(0.1, textW); textH = Math.max(0.1, textH);
                if(imageX !== null) { imageW = Math.max(0.1, imageW); imageH = Math.max(0.1, imageH);}


                // Add Title (H2/H3)
                const contentTitle = headings.find(h => h.tagName === 'H2' || h.tagName === 'H3');
                if (contentTitle) {
                     pptxSlide.addText(contentTitle.textContent, {
                        ...titleOptionsBase,
                        fontSize: fontSizes.h1,
                        x: P(titleX), y: P(titleY), w: P(titleW), h: P(titleHeight),
                        valign: 'middle'
                    });
                }

                // --- Kumpulkan semua konten (paragraf dan list) ke dalam satu array --- //
                let combinedContentItems = [];
                slideContentElements.forEach(el => {
                    if (el.tagName === 'P' && el.textContent.trim()) {
                        combinedContentItems.push({
                            text: el.textContent.trim(),
                            options: {
                                fontSize: fontSizes.body,
                                color: textColor,
                                fontFace: 'Poppins',
                                breakLine: true // Tambahkan spasi setelah paragraf
                            }
                        });
                    } else if (el.tagName === 'UL' || el.tagName === 'OL') {
                        const listItems = Array.from(el.querySelectorAll('li'));
                        listItems.forEach((item, listItemIndex) => {
                            if (item.textContent.trim()) {
                                combinedContentItems.push({
                                    text: item.textContent.trim(),
                                    options: {
                                        bullet: { type: el.tagName === 'OL' ? 'number' : 'bullet', indent: 20 },
                                        fontSize: fontSizes.h3, // Gunakan h3 untuk item list
                                        color: textColor,
                                        fontFace: 'Poppins',
                                        // Tidak ada breakLine di sini, jarak diatur oleh lineSpacing pptx.addText
                                    }
                                });
                            }
                        });
                        // Tambahkan spasi setelah seluruh list
                        if (listItems.length > 0) {
                            combinedContentItems.push({ text: '', options: { breakLine: true } });
                        }
                    }
                });

                // Hapus breakLine terakhir jika ada
                if (combinedContentItems.length > 0 && combinedContentItems[combinedContentItems.length - 1].options.breakLine && !combinedContentItems[combinedContentItems.length - 1].text) {
                    combinedContentItems.pop();
                }

                // Add combined content text block
                if (combinedContentItems.length > 0) {
                    pptxSlide.addText(combinedContentItems, {
                       // x, y, w, h diambil dari textX, textY, textW, textH yang sudah dihitung
                        x: P(textX), y: P(textY), w: P(textW), h: P(textH),
                        lineSpacing: lineSpacingBody, // Gunakan lineSpacing body untuk konsistensi
                        fit: 'shrink', // Kunci utama agar pas dan konsisten
                        valign: 'top'
                    });
                }

                 // Add Image or Placeholder
                 if (imageX !== null && imageW > 0 && imageH > 0) { // Hanya tambah jika ada area gambar
                     try {
                         const placeholderOptions = {
                             x: P(imageX), y: P(imageY), w: P(imageW), h: P(imageH),
                             fill: { color: C(themePalette.secondary), alpha: 10 },
                             line: { color: C(themePalette.primary), width: 0.5, dashType: 'dot' }
                         };
                         if (imageSrc) {
                             pptxSlide.addImage({ path: imageSrc, x: P(imageX), y: P(imageY), w: P(imageW), h: P(imageH), sizing: { type: 'contain', w: P(imageW), h: P(imageH) } });
                         } else {
                             pptxSlide.addShape('rect', placeholderOptions);
                         }
                     } catch (imageError) {
                         console.error('Error adding image:', imageError);
                         pptxSlide.addShape('rect', { x: P(imageX), y: P(imageY), w: P(imageW), h: P(imageH), fill: { color: 'F0F0F0', alpha: 20 }, line: { color: 'FF0000', width: 1 } });
                     }
                 }
            } // End content slide layout
        }); // End slides.forEach

        // Save the presentation
        pptx.writeFile({ fileName: `${sanitizeFileName(presentationData.title)}_SingleBlock.pptx` }) // Nama file baru
            .then(() => {
                if(exportContainer.contains(loadingIndicator)){
                     exportContainer.removeChild(loadingIndicator);
                }
                exportModal.style.display = 'none';
            })
            .catch(error => {
                console.error('Error generating LayoutFix PowerPoint:', error);
                if(exportContainer.contains(loadingIndicator)){
                     exportContainer.removeChild(loadingIndicator);
                }
                alert('Failed to generate PowerPoint file. Please try again.');
            });
    } catch (error) {
        console.error('Error in LayoutFix PowerPoint generation:', error);
        alert('Failed to generate PowerPoint file. Check console for details.');
        const exportContainer = document.querySelector('.modal-content');
        const loadingIndicator = exportContainer.querySelector('.loading-indicator');
        if(loadingIndicator && exportContainer.contains(loadingIndicator)){
             exportContainer.removeChild(loadingIndicator);
        }
        exportModal.style.display = 'none';
    }
}

// Helper functions for color manipulation
function hexToRgb(hex) {
    let result = /^#?([a-f\\d]{2})([a-f\\d]{2})([a-f\\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

function rgbToHex(r, g, b) {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
}

function rgbToHsl(r, g, b) {
    r /= 255, g /= 255, b /= 255;
    let max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max == min) {
        h = s = 0; // achromatic
    } else {
        let d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToRgb(h, s, l) {
    h /= 360;
    s /= 100;
    l /= 100;
    let r, g, b;

    if (s == 0) {
        r = g = b = l; // achromatic
    } else {
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        let q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        let p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
    }
    return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}
