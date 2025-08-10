class DocumentManager {
    constructor() {
        this.documents = [];
        this.currentDocumentId = null;
        this.isEditing = false;
        this.pendingAction = null;
        
        // Wait for DOM to be fully ready
        this.init();
    }
    
    async init() {
        // Get DOM Elements
        this.elements = {
            documentList: document.getElementById('documentList'),
            noDocumentsMessage: document.getElementById('noDocumentsMessage'),
            documentTitle: document.getElementById('documentTitle'),
            documentContent: document.getElementById('documentContent'),
            searchInput: document.getElementById('searchInput'),
            wordCount: document.getElementById('wordCount'),
            charCount: document.getElementById('charCount'),
            saveDocBtn: document.getElementById('saveDocBtn'),
            newDocBtn: document.getElementById('newDocBtn'),
            clearBtn: document.getElementById('clearBtn'),
            messageContainer: document.getElementById('messageContainer'),
            confirmModal: document.getElementById('confirmModal'),
            modalTitle: document.getElementById('modalTitle'),
            modalMessage: document.getElementById('modalMessage'),
            modalConfirmBtn: document.getElementById('modalConfirmBtn'),
            modalCancelBtn: document.getElementById('modalCancelBtn')
        };
        
        // Verify all elements exist
        for (const [key, element] of Object.entries(this.elements)) {
            if (!element) {
                console.error(`Element not found: ${key}`);
                return;
            }
        }
        
        // Initialize with sample document
        this.initializeSampleData();
        
        // Setup event listeners
        this.initializeEventListeners();
        
        // Initial render
        this.renderDocuments();
        this.updateStats();
        
        console.log('Document Manager initialized successfully');
    }
    
    initializeSampleData() {
        const sampleDoc = {
            id: "sample1",
            title: "Welcome Document",
            content: "Welcome to your Text Document Manager!\n\nThis is a sample document to show you how the app works. You can:\n- Edit this text directly\n- Save new documents\n- Search through your documents\n- Delete documents you no longer need\n\nStart by pasting your own text content and giving it a title!",
            createdAt: "2025-08-11T01:07:00.000Z",
            updatedAt: "2025-08-11T01:07:00.000Z",
            wordCount: 45
        };
        this.documents.push(sampleDoc);
    }
    
    initializeEventListeners() {
        // Save document
        this.elements.saveDocBtn.onclick = () => {
            console.log('Save button clicked');
            this.saveDocument();
        };
        
        // New document
        this.elements.newDocBtn.onclick = () => {
            console.log('New document button clicked');
            this.newDocument();
        };
        
        // Clear editor
        this.elements.clearBtn.onclick = () => {
            console.log('Clear button clicked');
            this.clearEditor();
        };
        
        // Search functionality
        this.elements.searchInput.oninput = (e) => {
            this.filterDocuments(e.target.value);
        };
        
        // Real-time stats update
        this.elements.documentContent.oninput = () => {
            this.updateStats();
            this.markAsEditing();
        };
        
        // Title input
        this.elements.documentTitle.oninput = () => {
            this.markAsEditing();
        };
        
        // Modal controls
        this.elements.modalCancelBtn.onclick = () => {
            console.log('Modal cancel clicked');
            this.hideModal();
        };
        
        this.elements.modalConfirmBtn.onclick = () => {
            console.log('Modal confirm clicked');
            this.executeModalAction();
        };
        
        // Keyboard shortcuts
        document.onkeydown = (e) => {
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                this.saveDocument();
            }
        };
        
        // Click outside modal to close
        this.elements.confirmModal.onclick = (e) => {
            if (e.target === this.elements.confirmModal) {
                this.hideModal();
            }
        };
        
        console.log('Event listeners initialized');
    }
    
    generateId() {
        return 'doc_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    countWords(text) {
        if (!text || text.trim() === '') return 0;
        return text.trim().split(/\s+/).length;
    }
    
    updateStats() {
        const content = this.elements.documentContent.value || '';
        const wordCount = this.countWords(content);
        const charCount = content.length;
        
        this.elements.wordCount.textContent = `Words: ${wordCount}`;
        this.elements.charCount.textContent = `Characters: ${charCount}`;
    }
    
    markAsEditing() {
        this.isEditing = true;
    }
    
    saveDocument() {
        console.log('Save document called');
        
        const title = this.elements.documentTitle.value.trim();
        const content = this.elements.documentContent.value || '';
        
        if (!content.trim()) {
            this.showMessage('Please enter some content before saving.', 'error');
            return;
        }
        
        const wordCount = this.countWords(content);
        const now = new Date().toISOString();
        
        if (this.currentDocumentId) {
            // Update existing document
            const docIndex = this.documents.findIndex(doc => doc.id === this.currentDocumentId);
            if (docIndex !== -1) {
                this.documents[docIndex] = {
                    ...this.documents[docIndex],
                    title: title || this.documents[docIndex].title,
                    content: content,
                    updatedAt: now,
                    wordCount: wordCount
                };
                this.showMessage('Document updated successfully!', 'success');
                console.log('Document updated');
            }
        } else {
            // Create new document
            const newDoc = {
                id: this.generateId(),
                title: title || `Untitled Document ${this.documents.length + 1}`,
                content: content,
                createdAt: now,
                updatedAt: now,
                wordCount: wordCount
            };
            
            this.documents.unshift(newDoc);
            this.currentDocumentId = newDoc.id;
            this.showMessage('Document saved successfully!', 'success');
            console.log('New document created:', newDoc.title);
        }
        
        this.isEditing = false;
        this.renderDocuments();
    }
    
    loadDocument(id) {
        console.log('Load document called:', id);
        
        const doc = this.documents.find(d => d.id === id);
        if (!doc) {
            console.error('Document not found:', id);
            return;
        }
        
        // Check if current content has unsaved changes
        if (this.isEditing && this.hasUnsavedChanges()) {
            this.showConfirmModal(
                'Unsaved Changes',
                'You have unsaved changes. Do you want to discard them and load the selected document?',
                () => {
                    this.forceLoadDocument(doc);
                }
            );
            return;
        }
        
        this.forceLoadDocument(doc);
    }
    
    forceLoadDocument(doc) {
        console.log('Force loading document:', doc.title);
        
        this.elements.documentTitle.value = doc.title;
        this.elements.documentContent.value = doc.content;
        this.currentDocumentId = doc.id;
        this.isEditing = false;
        this.updateStats();
        this.updateActiveDocument();
    }
    
    hasUnsavedChanges() {
        if (!this.currentDocumentId) {
            return this.elements.documentContent.value.trim() !== '' || 
                   this.elements.documentTitle.value.trim() !== '';
        }
        
        const currentDoc = this.documents.find(d => d.id === this.currentDocumentId);
        if (!currentDoc) return false;
        
        return this.elements.documentContent.value !== currentDoc.content ||
               this.elements.documentTitle.value !== currentDoc.title;
    }
    
    newDocument() {
        console.log('New document called');
        
        if (this.isEditing && this.hasUnsavedChanges()) {
            this.showConfirmModal(
                'Unsaved Changes',
                'You have unsaved changes. Do you want to discard them and create a new document?',
                () => {
                    this.forceNewDocument();
                }
            );
            return;
        }
        
        this.forceNewDocument();
    }
    
    forceNewDocument() {
        console.log('Force new document');
        
        this.elements.documentTitle.value = '';
        this.elements.documentContent.value = '';
        this.currentDocumentId = null;
        this.isEditing = false;
        this.updateStats();
        this.updateActiveDocument();
        this.elements.documentContent.focus();
    }
    
    clearEditor() {
        console.log('Clear editor called');
        
        if (this.elements.documentContent.value.trim() === '' && 
            this.elements.documentTitle.value.trim() === '') {
            return;
        }
        
        this.showConfirmModal(
            'Clear Editor',
            'Are you sure you want to clear the editor? This action cannot be undone.',
            () => {
                this.forceNewDocument();
            }
        );
    }
    
    deleteDocument(id) {
        console.log('Delete document called:', id);
        
        const doc = this.documents.find(d => d.id === id);
        if (!doc) {
            console.error('Document not found for deletion:', id);
            return;
        }
        
        this.showConfirmModal(
            'Delete Document',
            `Are you sure you want to delete "${doc.title}"? This action cannot be undone.`,
            () => {
                console.log('Deleting document:', doc.title);
                this.documents = this.documents.filter(d => d.id !== id);
                
                if (this.currentDocumentId === id) {
                    this.forceNewDocument();
                }
                
                this.renderDocuments();
                this.showMessage('Document deleted successfully!', 'success');
            }
        );
    }
    
    filterDocuments(query) {
        const items = this.elements.documentList.querySelectorAll('.document-item');
        const lowerQuery = query.toLowerCase();
        let visibleCount = 0;
        
        items.forEach(item => {
            const title = item.querySelector('h4').textContent.toLowerCase();
            const isVisible = title.includes(lowerQuery);
            item.style.display = isVisible ? 'block' : 'none';
            if (isVisible) visibleCount++;
        });
        
        // Show/hide no documents message based on search results
        const hasDocuments = this.documents.length > 0;
        const hasVisibleDocuments = visibleCount > 0;
        
        if (!hasDocuments) {
            this.elements.noDocumentsMessage.style.display = 'block';
            this.elements.noDocumentsMessage.innerHTML = '<p>No documents yet</p><p>Create your first document!</p>';
        } else if (!hasVisibleDocuments && query.trim() !== '') {
            this.elements.noDocumentsMessage.style.display = 'block';
            this.elements.noDocumentsMessage.innerHTML = '<p>No documents found</p><p>Try a different search term</p>';
        } else {
            this.elements.noDocumentsMessage.style.display = 'none';
        }
    }
    
    renderDocuments() {
        console.log('Rendering documents:', this.documents.length);
        
        // Clear existing items except the no documents message
        const existingItems = this.elements.documentList.querySelectorAll('.document-item');
        existingItems.forEach(item => item.remove());
        
        if (this.documents.length === 0) {
            this.elements.noDocumentsMessage.style.display = 'block';
            this.elements.noDocumentsMessage.innerHTML = '<p>No documents yet</p><p>Create your first document!</p>';
            return;
        }
        
        this.elements.noDocumentsMessage.style.display = 'none';
        
        this.documents.forEach(doc => {
            const item = this.createDocumentItem(doc);
            this.elements.documentList.appendChild(item);
        });
        
        this.updateActiveDocument();
        
        // Apply current search filter if any
        const currentSearch = this.elements.searchInput.value;
        if (currentSearch && currentSearch.trim()) {
            this.filterDocuments(currentSearch);
        }
    }
    
    createDocumentItem(doc) {
        const item = document.createElement('div');
        item.className = 'document-item';
        item.dataset.id = doc.id;
        
        const createdDate = new Date(doc.createdAt).toLocaleDateString();
        const updatedDate = new Date(doc.updatedAt).toLocaleDateString();
        const dateText = createdDate === updatedDate ? createdDate : `Updated ${updatedDate}`;
        
        item.innerHTML = `
            <h4>${doc.title}</h4>
            <div class="document-meta">
                <span class="document-date">${dateText}</span>
                <span class="word-count">${doc.wordCount} words</span>
            </div>
            <button class="delete-btn" title="Delete document">×</button>
        `;
        
        // Add click event to load document (but not on delete button)
        item.onclick = (e) => {
            if (!e.target.classList.contains('delete-btn')) {
                console.log('Document item clicked:', doc.id);
                this.loadDocument(doc.id);
            }
        };
        
        // Add delete button event
        const deleteBtn = item.querySelector('.delete-btn');
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            console.log('Delete button clicked for:', doc.id);
            this.deleteDocument(doc.id);
        };
        
        return item;
    }
    
    updateActiveDocument() {
        const items = this.elements.documentList.querySelectorAll('.document-item');
        items.forEach(item => {
            if (item.dataset.id === this.currentDocumentId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }
    
    showMessage(message, type = 'success') {
        console.log('Showing message:', message, type);
        
        const messageElement = document.createElement('div');
        messageElement.className = `message ${type}`;
        messageElement.textContent = message;
        
        this.elements.messageContainer.classList.remove('hidden');
        this.elements.messageContainer.appendChild(messageElement);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (messageElement.parentNode) {
                messageElement.remove();
            }
            if (this.elements.messageContainer.children.length === 0) {
                this.elements.messageContainer.classList.add('hidden');
            }
        }, 3000);
    }
    
    showConfirmModal(title, message, onConfirm) {
        console.log('Showing confirm modal:', title);
        
        this.elements.modalTitle.textContent = title;
        this.elements.modalMessage.textContent = message;
        this.pendingAction = onConfirm;
        this.elements.confirmModal.classList.remove('hidden');
        this.elements.modalConfirmBtn.focus();
    }
    
    hideModal() {
        console.log('Hiding modal');
        this.elements.confirmModal.classList.add('hidden');
        this.pendingAction = null;
    }
    
    executeModalAction() {
        console.log('Executing modal action');
        if (this.pendingAction) {
            this.pendingAction();
        }
        this.hideModal();
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing Document Manager');
    window.documentManager = new DocumentManager();
});