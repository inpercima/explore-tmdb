const LIST_URL = '**/api/rest/list*';

/**
 * Opens the dashboard, submits the given list ID and waits until the stubbed
 * backend response has been rendered. No request leaves the browser.
 */
function loadList(listId = '13628'): void {
  cy.intercept('GET', LIST_URL, { fixture: 'list-13628.json' }).as('getList');
  cy.visit('/');
  cy.get('input[formControlName="listId"]').type(listId, { force: true });
  cy.contains('button', 'RUN/UPDATE').click();
  cy.wait('@getList');
  cy.contains('List name: inpercima - all seen movies').should('be.visible');
}

function filterItems(term: string): void {
  cy.get('input[formControlName="filter"]').clear({ force: true }).type(term, { force: true });
}

describe('explore TMDb', () => {
  beforeEach(() => {
    cy.intercept('GET', LIST_URL, { fixture: 'list-13628.json' }).as('getList');
    cy.visit('/');
  });

  describe('landing page', () => {
    it('renders the toolbar with the application name and repository link', () => {
      cy.get('mat-toolbar').should('contain.text', 'explore TMDb');
      cy.contains('a', 'GitHub')
        .should('have.attr', 'href', 'https://github.com/inpercima/explore-tmdb')
        .and('have.attr', 'target', '_blank');
    });

    it('shows the application info in a dialog that can be closed again', () => {
      cy.contains('button', 'APP INFO').click();
      cy.contains('h2', 'Overview').should('be.visible');
      cy.contains('A simple web app that allows users to browse public lists').should('be.visible');
      cy.contains('button', 'Close').click();
      cy.contains('h2', 'Overview').should('not.exist');
    });

    it('starts with an empty list ID, the default language and a disabled submit button', () => {
      cy.get('input[formControlName="listId"]').should('have.value', '');
      cy.get('input[formControlName="language"]').should('have.value', 'de');
      cy.contains('button', 'RUN/UPDATE').should('be.disabled');
    });

    it('enables the submit button as soon as a list ID is entered', () => {
      cy.get('input[formControlName="listId"]').type('13628', { force: true });
      cy.contains('button', 'RUN/UPDATE').should('be.enabled');
    });
  });

  describe('choosing a list', () => {
    it('suggests the predefined lists and narrows them down while typing', () => {
      cy.get('input[formControlName="listId"]').type('1', { force: true });
      cy.get('mat-option').should('have.length', 2);
      cy.get('mat-option').eq(0).should('contain.text', '13628 (inpercima - all seen movies)');
      cy.get('mat-option').eq(1).should('contain.text', '102118 (inpercima - all seen series)');

      cy.get('input[formControlName="listId"]').type('0', { force: true });
      cy.get('mat-option').should('have.length', 1);
      cy.contains('mat-option', '102118 (inpercima - all seen series)').should('be.visible');
    });

    it('fills the input with the selected suggestion', () => {
      cy.get('input[formControlName="listId"]').type('10', { force: true });
      cy.contains('mat-option', '102118 (inpercima - all seen series)').click();
      cy.get('input[formControlName="listId"]').should('have.value', '102118');
      cy.contains('button', 'RUN/UPDATE').should('be.enabled');
    });

    it('accepts a custom list ID that is not part of the suggestions', () => {
      cy.get('input[formControlName="listId"]').type('987654', { force: true });
      cy.contains('button', 'RUN/UPDATE').should('be.enabled');
    });
  });

  describe('loading a list', () => {
    it('requests the entered list ID and language from the API', () => {
      cy.get('input[formControlName="listId"]').type('13628', { force: true });
      cy.get('input[formControlName="language"]').clear({ force: true }).type('en', { force: true });
      cy.contains('button', 'RUN/UPDATE').click();

      cy.wait('@getList').then(({ request }) => {
        expect(request.query).to.include({ listId: '13628', language: 'en' });
      });
      cy.contains('List name: inpercima - all seen movies').should('be.visible');
    });

    it('uses German as default language', () => {
      cy.get('input[formControlName="listId"]').type('102118', { force: true });
      cy.contains('button', 'RUN/UPDATE').click();

      cy.wait('@getList').then(({ request }) => {
        expect(request.query).to.include({ listId: '102118', language: 'de' });
      });
    });

    it('shows a loading indicator until the response arrives', () => {
      cy.intercept('GET', LIST_URL, { fixture: 'list-13628.json', delay: 1500 }).as('delayedList');
      cy.get('input[formControlName="listId"]').type('13628', { force: true });
      cy.contains('button', 'RUN/UPDATE').click();

      cy.contains('Loading list ...').should('be.visible');
      cy.get('mat-progress-bar').should('be.visible');

      cy.wait('@delayedList');
      cy.contains('List name: inpercima - all seen movies').should('be.visible');
      cy.contains('Loading list ...').should('not.exist');
      cy.get('mat-progress-bar').should('not.exist');
    });

    it('shows the list name, description and filter input after loading', () => {
      loadList();
      cy.contains('List description: Fixture list for the end-to-end tests.').should('be.visible');
      cy.get('input[formControlName="filter"]').should('be.visible');
    });
  });

  describe('filtering list items', () => {
    beforeEach(() => {
      loadList();
    });

    it('shows all matching items with their details', () => {
      filterItems('matrix');

      cy.contains('Found 2 item(s).').should('be.visible');
      cy.get('mat-list-item').should('have.length', 2);

      cy.get('mat-list-item')
        .eq(0)
        .within(() => {
          cy.contains('span', /^The Matrix$/).should('be.visible');
          cy.get('[aria-label="Original title"]').should('have.text', 'The Matrix');
          cy.get('[aria-label="Release date"]').should('have.text', '1999-03-31');
          cy.get('[aria-label="Cast"]').should(
            'have.text',
            'Keanu Reeves, Laurence Fishburne, Carrie-Anne Moss, Hugo Weaving, Gloria Foster'
          );
          cy.contains('Rewatch every year.').should('be.visible');
          cy.get('br').should('have.length', 1);
        });

      cy.get('mat-list-item')
        .eq(1)
        .within(() => {
          cy.contains('span', /^The Matrix Reloaded$/).should('be.visible');
          cy.get('[aria-label="Release date"]').should('have.text', '2003-05-15');
          cy.get('[aria-label="Cast"]').should('contain.text', 'Jada Pinkett Smith');
        });
    });

    it('renders the comment as HTML and keeps unicode original titles intact', () => {
      filterItems('spirited');

      cy.contains('Found 1 item(s).').should('be.visible');
      cy.get('mat-list-item').should('have.length', 1);
      cy.get('mat-list-item').within(() => {
        cy.contains('span', /^Spirited Away$/).should('be.visible');
        cy.get('[aria-label="Original title"]').should('have.text', '千と千尋の神隠し');
        cy.get('[aria-label="Release date"]').should('have.text', '2001-07-20');
        cy.get('[aria-label="Cast"]').should('have.text', 'Rumi Hiiragi, Miyu Irino, Mari Natsuki, Takashi Naito, Yasuko Sawaguchi');
      });
    });

    it('matches titles case-insensitively', () => {
      filterItems('INTERSTELLAR');

      cy.contains('Found 1 item(s).').should('be.visible');
      cy.get('mat-list-item').should('have.length', 1);
      cy.get('mat-list-item').should('contain.text', 'Interstellar');
      cy.get('mat-list-item').should('contain.text', '2014-11-07');
    });

    it('shows the comment of a single item as text', () => {
      filterItems('inception');

      cy.contains('Found 1 item(s).').should('be.visible');
      cy.get('mat-list-item').should('have.length', 1);
      cy.get('mat-list-item').should('contain.text', 'Dream within a dream.');
    });

    it('reports when no item matches the filter', () => {
      filterItems('no-such-movie');

      cy.contains('No entry found.').should('be.visible');
      cy.get('mat-list-item').should('not.exist');
      cy.contains('Found 0 item(s).').should('not.exist');
    });

    it('ignores terms shorter than three characters and keeps the previous results', () => {
      filterItems('matrix');
      cy.contains('Found 2 item(s).').should('be.visible');

      cy.get('input[formControlName="filter"]').clear({ force: true }).type('in', { force: true });
      cy.wait(1500);
      cy.contains('Found 2 item(s).').should('be.visible');
      cy.get('mat-list-item').should('have.length', 2);
      cy.get('mat-list-item').should('not.contain.text', 'Inception');
    });
  });
});
