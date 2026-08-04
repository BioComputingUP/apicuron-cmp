import { Test, TestingModule } from '@nestjs/testing';
import { defineModel } from './define-model';
import { DomainEventOf } from '../events';
import { EventSourcedRepository } from '../repository/event-sourced-repository';
import { NestjsKurrentService } from '../nestjs-kurrent.service';
import { defineEvent } from '../events';

describe('defineModel', () => {
  const TestEvent = defineEvent<'TestEvent', { value: string }>('TestEvent');

  class TestModel extends defineModel({
    name: 'test-model',
    initialState: () => ({ value: 'initial' }),
    operations: {
      updateValue: (state, newValue: string) => {
        if (state.value === newValue) {
          throw new Error('Value is already set');
        }
        return TestEvent.create({ value: newValue });
      },
    },
    reducers: {
      TestEvent: (state, event: DomainEventOf<typeof TestEvent>) => {
        state.value = event.data.value;
        return state;
      },
    },
  }) {}

  describe('Decider', () => {
    it('should initialize state correctly', () => {
      const state = TestModel.decider.initialState();
      expect(state).toEqual({ value: 'initial' });
    });

    it('should evolve state correctly', () => {
      let state = TestModel.decider.initialState();
      state = TestModel.decider.evolve(
        state,
        TestEvent.create({ value: 'updated' }),
      );
      expect(state).toEqual({ value: 'updated' });
    });

    it('should decide correctly and return events', () => {
      const state = TestModel.decider.initialState();
      const events = TestModel.decider.decide(
        { type: 'updateValue', args: ['updated'] },
        state,
      );
      expect(events).toEqual(TestEvent.create({ value: 'updated' }));
    });

    it('should decide correctly and throw error from business logic', () => {
      const state = { value: 'same' };
      expect(() => {
        TestModel.decider.decide(
          { type: 'updateValue', args: ['same'] },
          state,
        );
      }).toThrow('Value is already set');
    });
  });

  describe('Service', () => {
    let service: TestModel;
    let repository: jest.Mocked<EventSourcedRepository>;

    beforeEach(async () => {
      repository = {
        loadAndExecuteDecider: jest.fn(),
      } as any;

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          TestModel,
          {
            provide: EventSourcedRepository,
            useValue: repository,
          },
        ],
      }).compile();

      service = module.get(TestModel);
    });

    it('should execute operation and map to repository call', async () => {
      await service.updateValue('123', 'new-val');

      expect(repository.loadAndExecuteDecider).toHaveBeenCalledWith(
        'test-model-123',
        TestModel.decider,
        { type: 'updateValue', args: ['new-val'] },
      );
    });
  });
});
